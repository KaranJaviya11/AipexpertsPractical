const express = require('express');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const commentValidator = require('../validators/comment.validator');
const commentController = require('../controllers/comment.controller');

/**
 * Routes under /api/issues/:issueId/comments.
 * Mounted inside the issue router, which already runs authenticate.
 */
const issueCommentRouter = express.Router({ mergeParams: true });

issueCommentRouter
  .route('/')
  .get(validate(commentValidator.listComments), commentController.listComments)
  .post(validate(commentValidator.addComment), commentController.addComment);

/** Routes under /api/comments/:commentId. */
const commentRouter = express.Router();

commentRouter.use(authenticate);

commentRouter
  .route('/:commentId')
  .patch(validate(commentValidator.editComment), commentController.editComment)
  .delete(validate(commentValidator.deleteComment), commentController.deleteComment);

module.exports = { issueCommentRouter, commentRouter };
