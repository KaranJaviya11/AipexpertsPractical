const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/tokens');
const User = require('../models/User');
const Session = require('../models/Session');

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * Requires a valid access token in "Authorization: Bearer <token>".
 *
 * Checks, in order: JWT signature/issuer/audience/expiry, that the session still
 * exists (logout deletes it), that the user exists, and that the token version
 * matches (logout-all and role change increase it).
 *
 * Sets req.user (User document, role always fresh from the DB) and req.auth.sessionId.
 */
const authenticate = async (req, _res, next) => {
  const match = BEARER_PATTERN.exec(req.headers.authorization || '');
  if (!match) {
    throw ApiError.unauthorized('Access token is missing');
  }

  // Throws TokenExpiredError / JsonWebTokenError, mapped to 401 by the error handler.
  const payload = verifyAccessToken(match[1]);

  if (!mongoose.isValidObjectId(payload.sub) || !mongoose.isValidObjectId(payload.sid)) {
    throw ApiError.unauthorized('Invalid access token');
  }

  const [session, user] = await Promise.all([
    Session.exists({ _id: payload.sid, user: payload.sub, expiresAt: { $gt: new Date() } }),
    User.findById(payload.sub),
  ]);

  if (!session) {
    throw ApiError.unauthorized('Session has ended, please log in again');
  }
  if (!user || user.tokenVersion !== payload.ver) {
    throw ApiError.unauthorized('Access token is no longer valid, please log in again');
  }

  req.user = user;
  req.auth = { sessionId: payload.sid };
  next();
};

/**
 * Allows the request only if the logged-in user has one of the given roles.
 * Must run after authenticate.
 */
const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };

module.exports = { authenticate, authorize };
