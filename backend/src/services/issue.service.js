const ApiError = require('../utils/ApiError');
const Issue = require('../models/Issue');
const Project = require('../models/Project');
const User = require('../models/User');
const Comment = require('../models/Comment');
const { ROLES, ACTIVITY_ACTION } = require('../constants/enums');
const { getAccessibleProject } = require('./projectAccess.service');
const activityService = require('./activity.service');

const USER_FIELDS = 'name email role';
const ISSUE_POPULATE = [
  { path: 'assignee', select: USER_FIELDS },
  { path: 'reporter', select: USER_FIELDS },
];

const sameId = (a, b) => String(a ?? '') === String(b ?? '');
const idOf = (value) => value?._id ?? value ?? null;

const canManageIssues = (user) => user.role === ROLES.ADMIN || user.role === ROLES.MANAGER;

/** Loads an issue and checks that the user can access its project. */
const loadIssueForUser = async (issueId, user) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw ApiError.notFound('Issue not found');
  }
  const project = await getAccessibleProject(issue.project, user);
  return { issue, project };
};

/** Assignee must be a member of the project. Returns the user (or null when unassigned). */
const resolveAssignee = async (project, assigneeId) => {
  if (!assigneeId) {
    return null;
  }
  if (!project.hasMember(assigneeId)) {
    throw ApiError.badRequest('Assignee must be a member of this project', [
      { field: 'assigneeId', message: 'Assignee must be a member of this project' },
    ]);
  }
  const assignee = await User.findById(assigneeId).select('name');
  if (!assignee) {
    throw ApiError.badRequest('Assignee not found', [
      { field: 'assigneeId', message: 'Assignee not found' },
    ]);
  }
  return assignee;
};

/** Takes the next issue number for the project atomically (101, 102, ...). */
const nextIssueNumber = async (projectId) => {
  const project = await Project.findByIdAndUpdate(
    projectId,
    { $inc: { issueCounter: 1 } },
    { returnDocument: 'after', projection: { key: 1, issueCounter: 1 } },
  );
  return { number: project.issueCounter, key: `${project.key}-${project.issueCounter}` };
};

const populateIssue = (issue) => issue.populate(ISSUE_POPULATE);

/**
 * Creates an issue; the logged-in user is the reporter.
 * MEMBER may leave it unassigned or assign it to themselves only.
 */
const createIssue = async (projectId, data, user) => {
  const project = await getAccessibleProject(projectId, user);
  const { assigneeId = null, ...fields } = data;

  if (!canManageIssues(user) && assigneeId && !sameId(assigneeId, user._id)) {
    throw ApiError.forbidden('Members can only assign issues to themselves');
  }
  const assignee = await resolveAssignee(project, assigneeId);

  const { number, key } = await nextIssueNumber(project._id);
  const issue = await Issue.create({
    ...fields,
    project: project._id,
    issueNumber: number,
    key,
    assignee: assignee?._id ?? null,
    reporter: user._id,
  });

  const base = { issue: issue._id, project: project._id, actor: user._id };
  const activities = [{ ...base, action: ACTIVITY_ACTION.ISSUE_CREATED, to: key }];
  if (assignee) {
    activities.push({ ...base, action: ACTIVITY_ACTION.ASSIGNEE_CHANGED, to: assignee.name });
  }
  await activityService.recordActivities(activities);

  return populateIssue(issue);
};

const getIssue = async (issueId, user) => {
  const { issue } = await loadIssueForUser(issueId, user);
  return populateIssue(issue);
};

/**
 * Updates any issue fields. Used by both PATCH /issues/:id and PATCH /issues/:id/status.
 *
 * ADMIN/MANAGER: any issue in their projects, any field.
 * MEMBER: only issues assigned to them, every field except the assignee.
 *
 * Priority, status and assignee changes are written to the activity log.
 * Fields sent with their current value are not counted as changes.
 */
const updateIssue = async (issueId, data, user) => {
  const { issue, project } = await loadIssueForUser(issueId, user);
  const isMember = !canManageIssues(user);

  if (isMember && !sameId(issue.assignee, user._id)) {
    throw ApiError.forbidden('Members can only update issues assigned to them');
  }

  const base = { issue: issue._id, project: project._id, actor: user._id };
  const activities = [];

  for (const field of ['title', 'description', 'type']) {
    if (data[field] !== undefined && data[field] !== issue[field]) {
      issue[field] = data[field];
    }
  }

  if (data.dueDate !== undefined) {
    const current = issue.dueDate?.getTime() ?? null;
    const next = data.dueDate?.getTime() ?? null;
    if (current !== next) {
      issue.dueDate = data.dueDate;
    }
  }

  if (data.priority !== undefined && data.priority !== issue.priority) {
    activities.push({
      ...base,
      action: ACTIVITY_ACTION.PRIORITY_CHANGED,
      from: issue.priority,
      to: data.priority,
    });
    issue.priority = data.priority;
  }

  if (data.status !== undefined && data.status !== issue.status) {
    activities.push({
      ...base,
      action: ACTIVITY_ACTION.STATUS_CHANGED,
      from: issue.status,
      to: data.status,
    });
    issue.status = data.status;
  }

  if (data.assigneeId !== undefined && !sameId(data.assigneeId, issue.assignee)) {
    if (isMember) {
      throw ApiError.forbidden('Members cannot change the assignee');
    }
    const [previous, next] = await Promise.all([
      issue.assignee ? User.findById(issue.assignee).select('name') : null,
      resolveAssignee(project, data.assigneeId),
    ]);
    activities.push({
      ...base,
      action: ACTIVITY_ACTION.ASSIGNEE_CHANGED,
      from: previous?.name ?? null,
      to: next?.name ?? null,
    });
    issue.assignee = idOf(next);
  }

  if (issue.isModified()) {
    await issue.save();
    await activityService.recordActivities(activities);
  }

  return populateIssue(issue);
};

/** ADMIN only (enforced by the route). Also removes the issue's comments and activity. */
const deleteIssue = async (issueId, user) => {
  const { issue } = await loadIssueForUser(issueId, user);
  await Issue.deleteOne({ _id: issue._id });
  await Promise.all([
    Comment.deleteMany({ issue: issue._id }),
    activityService.deleteIssueActivity(issue._id),
  ]);
};

const listActivity = async (issueId, query, user) => {
  const { issue } = await loadIssueForUser(issueId, user);
  return activityService.listIssueActivity(issue, query);
};

/** True when the user is assignee of at least one issue in the project. */
const hasAssignedIssues = (projectId, userId) =>
  Issue.exists({ project: projectId, assignee: userId });

module.exports = {
  loadIssueForUser,
  createIssue,
  getIssue,
  updateIssue,
  deleteIssue,
  listActivity,
  hasAssignedIssues,
};
