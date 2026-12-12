const Joi = require('joi');
const { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } = require('../utils/pagination');

/** 24-character hex MongoDB ObjectId. */
const objectId = () =>
  Joi.string()
    .trim()
    .pattern(/^[a-f\d]{24}$/i)
    .messages({ 'string.pattern.base': '{{#label}} must be a valid id' });

/** page & limit query parameters for page-based pagination. */
const paginationQuery = {
  page: Joi.number().integer().min(1).default(DEFAULT_PAGE),
  limit: Joi.number().integer().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
};

/** Optional free-text search term. */
const searchQuery = Joi.string().trim().max(100).allow('');

module.exports = { objectId, paginationQuery, searchQuery };
