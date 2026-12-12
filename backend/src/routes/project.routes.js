const express = require('express');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { ROLES } = require('../constants/enums');
const projectValidator = require('../validators/project.validator');
const projectController = require('../controllers/project.controller');
const { projectIssueRouter, boardHandlers } = require('./issue.routes');

const router = express.Router();
const adminOnly = authorize(ROLES.ADMIN);

router.use(authenticate);

router
  .route('/')
  .post(adminOnly, validate(projectValidator.createProject), projectController.createProject)
  .get(validate(projectValidator.listProjects), projectController.listProjects);

router
  .route('/:projectId')
  .get(validate(projectValidator.getProject), projectController.getProject)
  .patch(adminOnly, validate(projectValidator.updateProject), projectController.updateProject);

router.post(
  '/:projectId/members',
  adminOnly,
  validate(projectValidator.addMember),
  projectController.addMember,
);
router.delete(
  '/:projectId/members/:userId',
  adminOnly,
  validate(projectValidator.removeMember),
  projectController.removeMember,
);

router.use('/:projectId/issues', projectIssueRouter);
router.get('/:projectId/board', ...boardHandlers);

module.exports = router;
