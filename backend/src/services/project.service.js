const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination } = require('../utils/pagination');
const Project = require('../models/Project');
const User = require('../models/User');
const { ROLES } = require('../constants/enums');
const { getAccessibleProject } = require('./projectAccess.service');
const { hasAssignedIssues } = require('./issue.service');

const USER_FIELDS = 'name email role';
const PROJECT_POPULATE = [
  { path: 'createdBy', select: USER_FIELDS },
  { path: 'members', select: USER_FIELDS },
];

/** Project with createdBy and members populated, plus memberCount. */
const toDetails = async (project) => {
  await project.populate(PROJECT_POPULATE);
  return { ...project.toJSON(), memberCount: project.members.length };
};

const findProjectOr404 = async (projectId) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  return project;
};

/** Creates a project; the creator is added as its first member. */
const createProject = async (data, user) => {
  if (await Project.exists({ key: data.key })) {
    throw ApiError.conflict(`Project key "${data.key}" already exists`);
  }
  const project = await Project.create({
    ...data,
    createdBy: user._id,
    members: [user._id],
  });
  return toDetails(project);
};

/** ADMIN sees every project; other roles only projects they are a member of. */
const listProjects = async ({ search, status, page, limit }, user) => {
  const filter = {};
  if (user.role !== ROLES.ADMIN) {
    filter.members = user._id;
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { key: pattern }];
  }
  if (status) {
    filter.status = status;
  }

  const { skip } = getPagination({ page, limit });
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .select('-issueCounter -__v')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', USER_FIELDS)
      .lean(),
    Project.countDocuments(filter),
  ]);

  // The list shows a member count; the full member list is on the details endpoint.
  const data = projects.map(({ members, ...project }) => ({
    ...project,
    memberCount: members.length,
  }));

  return { data, page, limit, total };
};

const getProjectDetails = async (projectId, user) => {
  const project = await getAccessibleProject(projectId, user);
  return toDetails(project);
};

/** Updates name, description and/or status. The key is immutable. */
const updateProject = async (projectId, data) => {
  const project = await findProjectOr404(projectId);
  Object.assign(project, data);
  await project.save();
  return toDetails(project);
};

const addMember = async (projectId, userId) => {
  const project = await findProjectOr404(projectId);
  if (!(await User.exists({ _id: userId }))) {
    throw ApiError.notFound('User not found');
  }
  if (project.hasMember(userId)) {
    throw ApiError.conflict('User is already a member of this project');
  }

  // $addToSet keeps the list unique even if two requests arrive together.
  const updated = await Project.findByIdAndUpdate(
    projectId,
    { $addToSet: { members: userId } },
    { returnDocument: 'after' },
  );
  return toDetails(updated);
};

const removeMember = async (projectId, userId) => {
  const project = await findProjectOr404(projectId);
  if (!project.hasMember(userId)) {
    throw ApiError.notFound('User is not a member of this project');
  }

  if (await hasAssignedIssues(project._id, userId)) {
    throw ApiError.conflict(
      'This user still has issues assigned in this project. Reassign them first.',
    );
  }

  const updated = await Project.findByIdAndUpdate(
    projectId,
    { $pull: { members: userId } },
    { returnDocument: 'after' },
  );
  return toDetails(updated);
};

module.exports = {
  createProject,
  listProjects,
  getProjectDetails,
  updateProject,
  addMember,
  removeMember,
};
