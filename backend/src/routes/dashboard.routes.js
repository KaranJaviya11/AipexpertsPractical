const express = require('express');
const Joi = require('joi');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(authenticate);

// No parameters; any query string is rejected.
router.get('/stats', validate({ query: Joi.object({}) }), dashboardController.getStats);

module.exports = router;
