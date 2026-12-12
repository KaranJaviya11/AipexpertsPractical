const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/response');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const projectRoutes = require('./project.routes');
const { issueRouter } = require('./issue.routes');
const { commentRouter } = require('./comment.routes');
const dashboardRoutes = require('./dashboard.routes');

const router = express.Router();

const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

router.get('/health', (_req, res) =>
  sendSuccess(res, {
    message: 'Service is healthy',
    data: {
      status: 'ok',
      database: DB_STATES[mongoose.connection.readyState] || 'unknown',
      uptimeSeconds: Math.round(process.uptime()),
    },
  }),
);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/issues', issueRouter);
router.use('/comments', commentRouter);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
