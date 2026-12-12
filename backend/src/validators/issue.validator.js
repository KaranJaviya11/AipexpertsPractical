const Joi = require('joi');
const { ISSUE_TYPE, ISSUE_STATUS, ISSUE_PRIORITY } = require('../constants/enums');
const { objectId, paginationQuery, searchQuery } = require('./common');

const BOARD_DEFAULT_LIMIT = 20;
const BOARD_MAX_LIMIT = 50;
const SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'priority'];

const enumValue = (values) =>
  Joi.string()
    .trim()
    .uppercase()
    .valid(...values);

const startOfTodayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

/** ISO date, today or later. null clears the due date. */
const dueDate = Joi.date()
  .iso()
  .custom((value, helpers) => (value < startOfTodayUtc() ? helpers.error('date.past') : value))
  .allow(null)
  .messages({
    'date.format': 'dueDate must be an ISO date (YYYY-MM-DD)',
    'date.past': 'dueDate cannot be in the past',
  });

const title = Joi.string().trim().min(3).max(200);
const description = Joi.string().trim().max(5000).allow('');
const type = enumValue(Object.values(ISSUE_TYPE));
const status = enumValue(Object.values(ISSUE_STATUS));
const priority = enumValue(Object.values(ISSUE_PRIORITY));
const assigneeId = objectId().allow(null);

const issueIdParams = Joi.object({ issueId: objectId().required() });

const createIssue = {
  params: Joi.object({ projectId: objectId().required() }),
  body: Joi.object({
    title: title.required(),
    description,
    type: type.required(),
    status,
    priority,
    assigneeId,
    dueDate,
  }),
};

const getIssue = { params: issueIdParams };

const updateIssue = {
  params: issueIdParams,
  body: Joi.object({ title, description, type, status, priority, assigneeId, dueDate })
    .min(1)
    .messages({ 'object.min': 'Provide at least one field to update' }),
};

const updateStatus = {
  params: issueIdParams,
  body: Joi.object({ status: status.required() }),
};

const deleteIssue = { params: issueIdParams };

const listActivity = {
  params: issueIdParams,
  query: Joi.object({ ...paginationQuery }),
};

/** Search and filters shared by the issue list and the board. */
const issueFilters = {
  search: searchQuery,
  status,
  priority,
  type,
  // A user id, or "unassigned" for issues with no assignee.
  assignee: Joi.alternatives()
    .try(objectId(), Joi.string().trim().lowercase().valid('unassigned'))
    .messages({ 'alternatives.match': 'assignee must be a user id or "unassigned"' }),
};

const listIssues = {
  params: Joi.object({ projectId: objectId().required() }),
  query: Joi.object({
    ...issueFilters,
    sortBy: Joi.string()
      .valid(...SORT_FIELDS)
      .default('createdAt'),
    order: Joi.string().trim().lowercase().valid('asc', 'desc').default('desc'),
    ...paginationQuery,
  }),
};

/**
 * Board: without status -> first page of all 4 columns.
 * With status (+ cursor) -> next page of that column only (infinite scroll).
 */
const getBoard = {
  params: Joi.object({ projectId: objectId().required() }),
  query: Joi.object({
    ...issueFilters,
    cursor: Joi.string()
      .trim()
      .max(200)
      .pattern(/^[A-Za-z0-9_-]+$/)
      .messages({ 'string.pattern.base': 'cursor is not valid' }),
    limit: Joi.number().integer().min(1).max(BOARD_MAX_LIMIT).default(BOARD_DEFAULT_LIMIT),
  })
    .with('cursor', 'status')
    .messages({ 'object.with': 'status is required when cursor is used' }),
};

module.exports = {
  createIssue,
  getIssue,
  updateIssue,
  updateStatus,
  deleteIssue,
  listActivity,
  listIssues,
  getBoard,
};
