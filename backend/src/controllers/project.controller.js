const projectService = require('../services/project.service');
const { sendSuccess, sendPaginated } = require('../utils/response');

const createProject = async (req, res) => {
  const project = await projectService.createProject(req.validated.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Project created', data: { project } });
};

const listProjects = async (req, res) => {
  const result = await projectService.listProjects(req.validated.query, req.user);
  return sendPaginated(res, result);
};

const getProject = async (req, res) => {
  const project = await projectService.getProjectDetails(req.validated.params.projectId, req.user);
  return sendSuccess(res, { data: { project } });
};

const updateProject = async (req, res) => {
  const project = await projectService.updateProject(
    req.validated.params.projectId,
    req.validated.body,
  );
  return sendSuccess(res, { message: 'Project updated', data: { project } });
};

const addMember = async (req, res) => {
  const project = await projectService.addMember(
    req.validated.params.projectId,
    req.validated.body.userId,
  );
  return sendSuccess(res, { message: 'Member added', data: { project } });
};

const removeMember = async (req, res) => {
  const { projectId, userId } = req.validated.params;
  const project = await projectService.removeMember(projectId, userId);
  return sendSuccess(res, { message: 'Member removed', data: { project } });
};

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  addMember,
  removeMember,
};
