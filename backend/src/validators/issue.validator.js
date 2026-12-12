const Joi = require('joi');
const { ISSUE_TYPE, ISSUE_STATUS, ISSUE_PRIORITY } = require('../constants/enums');
const { objectId, paginationQuery } = require('./common');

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

module.exports = { createIssue, getIssue, updateIssue, updateStatus, deleteIssue, listActivity };
