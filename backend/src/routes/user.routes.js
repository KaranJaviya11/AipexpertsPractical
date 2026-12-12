const express = require('express');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { ROLES } = require('../constants/enums');
const userValidator = require('../validators/user.validator');
const userController = require('../controllers/user.controller');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.MANAGER),
  validate(userValidator.listUsers),
  userController.listUsers,
);
router.patch(
  '/:userId/role',
  authorize(ROLES.ADMIN),
  validate(userValidator.changeRole),
  userController.changeRole,
);

module.exports = router;
