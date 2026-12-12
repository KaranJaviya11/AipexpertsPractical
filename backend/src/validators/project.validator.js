const Joi = require('joi');
const { PROJECT_STATUS } = require('../constants/enums');
const { objectId, paginationQuery, searchQuery } = require('./common');

const name = Joi.string().trim().min(3).max(100);
const description = Joi.string().trim().max(2000).allow('');
const status = Joi.string()
  .trim()
  .uppercase()
  .valid(...Object.values(PROJECT_STATUS));

const projectIdParams = Joi.object({
  projectId: objectId().required(),
});

const createProject = {
  body: Joi.object({
    name: name.required(),
    key: Joi.string()
      .trim()
      .pattern(/^[A-Za-z]{2,10}$/)
      .uppercase()
      .required()
      .messages({ 'string.pattern.base': 'key must be 2-10 letters (A-Z)' }),
    description,
    status,
  }),
};

const listProjects = {
  query: Joi.object({
    search: searchQuery,
    status,
    ...paginationQuery,
  }),
};

const getProject = {
  params: projectIdParams,
};

const updateProject = {
  params: projectIdParams,
  body: Joi.object({
    name,
    description,
    status,
    key: Joi.forbidden().messages({ 'any.unknown': 'Project key cannot be changed' }),
  })
    .min(1)
    .messages({ 'object.min': 'Provide at least one field to update' }),
};

const addMember = {
  params: projectIdParams,
  body: Joi.object({
    userId: objectId().required(),
  }),
};

const removeMember = {
  params: Joi.object({
    projectId: objectId().required(),
    userId: objectId().required(),
  }),
};

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  addMember,
  removeMember,
};
