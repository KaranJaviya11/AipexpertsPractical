const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/response');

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

// Feature routers are mounted here in later phases, e.g.:
// router.use('/auth', authRoutes);

module.exports = router;
