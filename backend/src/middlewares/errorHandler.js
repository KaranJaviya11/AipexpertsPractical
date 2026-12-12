const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');

/**
 * Turns known library errors into ApiErrors with the right status code.
 * Returns null when the error is unexpected.
 */
const toApiError = (err) => {
  if (err instanceof ApiError) {
    return err;
  }

  // Malformed JSON / body too large (thrown by express.json)
  if (err.type === 'entity.parse.failed') {
    return ApiError.badRequest('Malformed JSON in request body');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large');
  }

  // Mongoose schema validation
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.badRequest('Validation failed', errors);
  }

  // Invalid ObjectId or type cast
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`, [
      { field: err.path, message: `Invalid value for ${err.path}` },
    ]);
  }

  // Unique index violation
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'field';
    return ApiError.conflict(`A record with this ${field} already exists`);
  }

  // JWT problems
  if (err.name === 'TokenExpiredError') {
    return ApiError.unauthorized('Access token expired');
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    return ApiError.unauthorized('Invalid access token');
  }

  return null;
};

// Express recognises error handlers by their 4 arguments, so `_next` must stay.
const errorHandler = (err, req, res, _next) => {
  const apiError = toApiError(err);

  if (apiError) {
    logger.debug(`${req.method} ${req.originalUrl} -> ${apiError.statusCode} ${apiError.message}`);
    const body = { success: false, message: apiError.message };
    if (apiError.errors.length) {
      body.errors = apiError.errors;
    }
    return res.status(apiError.statusCode).json(body);
  }

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, {
    message: err.message,
    stack: err.stack,
  });
  return res.status(500).json({ success: false, message: 'Internal server error' });
};

module.exports = errorHandler;
