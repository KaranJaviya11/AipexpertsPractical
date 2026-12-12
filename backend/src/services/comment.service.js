const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { getPagination } = require('../utils/pagination');
const Comment = require('../models/Comment');
const { ROLES, ACTIVITY_ACTION } = require('../constants/enums');
const { getAccessibleProject } = require('./projectAccess.service');
const { loadIssueForUser } = require('./issue.service');
const activityService = require('./activity.service');

const AUTHOR_FIELDS = 'name email role';
const editWindowMinutes = Math.round(env.commentEditWindowMs / 60000);

const isAuthor = (comment, user) => String(comment.author) === String(user._id);

/** Loads a comment and checks the user can still access its project. */
const loadCommentForUser = async (commentId, user) => {
  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw ApiError.notFound('Comment not found');
  }
  await getAccessibleProject(comment.project, user);
  return comment;
};

/** Comments of an issue, oldest first, paginated. */
const listComments = async (issueId, { page, limit }, user) => {
  const { issue } = await loadIssueForUser(issueId, user);
  const filter = { issue: issue._id };
  const { skip } = getPagination({ page, limit });

  const [data, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate('author', AUTHOR_FIELDS),
    Comment.countDocuments(filter),
  ]);

  return { data, page, limit, total };
};

/** Any project member can comment. Writes a COMMENT_ADDED activity. */
const addComment = async (issueId, content, user) => {
  const { issue, project } = await loadIssueForUser(issueId, user);

  const comment = await Comment.create({
    issue: issue._id,
    project: project._id,
    author: user._id,
    content,
  });

  await activityService.recordActivities([
    {
      issue: issue._id,
      project: project._id,
      actor: user._id,
      action: ACTIVITY_ACTION.COMMENT_ADDED,
    },
  ]);

  return comment.populate('author', AUTHOR_FIELDS);
};

/** Only the author, and only within the edit window after posting. */
const editComment = async (commentId, content, user) => {
  const comment = await loadCommentForUser(commentId, user);

  if (!isAuthor(comment, user)) {
    throw ApiError.forbidden('You can only edit your own comments');
  }
  if (Date.now() - comment.createdAt.getTime() > env.commentEditWindowMs) {
    throw ApiError.forbidden(
      `Comments can only be edited within ${editWindowMinutes} minutes of posting`,
    );
  }

  if (comment.content !== content) {
    comment.content = content;
    comment.editedAt = new Date();
    await comment.save();
  }

  return comment.populate('author', AUTHOR_FIELDS);
};

/** The author can delete their own comment; ADMIN can delete any comment. */
const deleteComment = async (commentId, user) => {
  const comment = await loadCommentForUser(commentId, user);

  if (!isAuthor(comment, user) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete your own comments');
  }

  await Comment.deleteOne({ _id: comment._id });
};

module.exports = { listComments, addComment, editComment, deleteComment };
