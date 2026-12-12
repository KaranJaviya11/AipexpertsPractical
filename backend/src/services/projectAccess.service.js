const ApiError = require('../utils/ApiError');
const Project = require('../models/Project');
const { ROLES } = require('../constants/enums');

/**
 * Loads a project the user is allowed to see.
 * ADMIN can access every project; everyone else must be a member.
 *
 * @throws 404 when the project does not exist, 403 when the user is not a member.
 */
const getAccessibleProject = async (projectId, user) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw ApiError.notFound('Project not found');
  }
  if (user.role !== ROLES.ADMIN && !project.hasMember(user._id)) {
    throw ApiError.forbidden('You are not a member of this project');
  }
  return project;
};

module.exports = { getAccessibleProject };
