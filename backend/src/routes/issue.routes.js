const express = require('express');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { ROLES } = require('../constants/enums');
const issueValidator = require('../validators/issue.validator');
const issueController = require('../controllers/issue.controller');
const { issueCommentRouter } = require('./comment.routes');

/**
 * Routes under /api/projects/:projectId/issues.
 * Mounted inside the project router, which already runs authenticate.
 */
const projectIssueRouter = express.Router({ mergeParams: true });

projectIssueRouter
  .route('/')
  .post(validate(issueValidator.createIssue), issueController.createIssue)
  .get(validate(issueValidator.listIssues), issueController.listIssues);

/** GET /api/projects/:projectId/board, also mounted inside the project router. */
const boardHandlers = [validate(issueValidator.getBoard), issueController.getBoard];

/** Routes under /api/issues/:issueId. */
const issueRouter = express.Router();

issueRouter.use(authenticate);

issueRouter
  .route('/:issueId')
  .get(validate(issueValidator.getIssue), issueController.getIssue)
  .patch(validate(issueValidator.updateIssue), issueController.updateIssue)
  .delete(
    authorize(ROLES.ADMIN),
    validate(issueValidator.deleteIssue),
    issueController.deleteIssue,
  );

// Used by the board's drag and drop.
issueRouter.patch(
  '/:issueId/status',
  validate(issueValidator.updateStatus),
  issueController.updateStatus,
);

issueRouter.get(
  '/:issueId/activity',
  validate(issueValidator.listActivity),
  issueController.listActivity,
);

issueRouter.use('/:issueId/comments', issueCommentRouter);

module.exports = { projectIssueRouter, issueRouter, boardHandlers };
