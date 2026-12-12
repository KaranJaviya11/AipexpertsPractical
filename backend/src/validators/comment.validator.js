const Joi = require('joi');
const { objectId, paginationQuery } = require('./common');

const content = Joi.string().trim().min(1).max(2000).messages({
  'string.empty': 'content cannot be empty',
});

const issueIdParams = Joi.object({ issueId: objectId().required() });
const commentIdParams = Joi.object({ commentId: objectId().required() });

const listComments = {
  params: issueIdParams,
  query: Joi.object({ ...paginationQuery }),
};

const addComment = {
  params: issueIdParams,
  body: Joi.object({ content: content.required() }),
};

const editComment = {
  params: commentIdParams,
  body: Joi.object({ content: content.required() }),
};

const deleteComment = {
  params: commentIdParams,
};

module.exports = { listComments, addComment, editComment, deleteComment };
