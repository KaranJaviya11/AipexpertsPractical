const Joi = require('joi');
const { ROLES } = require('../constants/enums');
const { objectId, paginationQuery, searchQuery } = require('./common');

const listUsers = {
  query: Joi.object({
    search: searchQuery,
    role: Joi.string()
      .trim()
      .uppercase()
      .valid(...Object.values(ROLES)),
    ...paginationQuery,
  }),
};

const changeRole = {
  params: Joi.object({
    userId: objectId().required(),
  }),
  body: Joi.object({
    role: Joi.string()
      .trim()
      .uppercase()
      .valid(...Object.values(ROLES))
      .required(),
  }),
};

module.exports = { listUsers, changeRole };
