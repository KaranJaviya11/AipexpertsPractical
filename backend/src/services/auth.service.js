const bcrypt = require('bcryptjs');
const env = require('../config/env');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const Session = require('../models/Session');
const { signAccessToken, generateRefreshToken, hashToken } = require('../utils/tokens');

const INVALID_CREDENTIALS = 'Invalid email or password';
const INVALID_REFRESH = 'Invalid or expired refresh token, please log in again';

// Compared against when the email is unknown, so a wrong email and a wrong password
// take about the same time (prevents finding registered emails by timing).
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

const buildAuthResult = (user, session, refreshToken) => ({
  user,
  accessToken: signAccessToken({
    userId: user._id,
    sessionId: session._id,
    tokenVersion: user.tokenVersion,
  }),
  expiresIn: env.jwt.accessExpiresInSeconds,
  refreshToken,
  refreshExpiresAt: session.expiresAt,
});

/** Creates a MEMBER account. Roles can only be changed later by an ADMIN. */
const register = async ({ name, email, password }) => {
  const existing = await User.exists({ email });
  if (existing) {
    throw ApiError.conflict('Email is already registered');
  }
  return User.create({ name, email, password });
};

/** Checks credentials and starts a new session. */
const login = async ({ email, password }, { userAgent, ip }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw ApiError.unauthorized(INVALID_CREDENTIALS);
  }
  if (!(await user.comparePassword(password))) {
    throw ApiError.unauthorized(INVALID_CREDENTIALS);
  }

  const refreshToken = generateRefreshToken();
  const session = await Session.create({
    user: user._id,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.refreshToken.expiresInMs),
    userAgent,
    ip,
  });

  return buildAuthResult(user, session, refreshToken);
};

/**
 * Swaps a refresh token for a new access token and a new refresh token (rotation).
 * The session's expiry is not extended.
 */
const refresh = async (refreshToken) => {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token is missing');
  }

  const presentedHash = hashToken(refreshToken);
  const newRefreshToken = generateRefreshToken();

  // Atomic: only one request can rotate a given token.
  const session = await Session.findOneAndUpdate(
    { refreshTokenHash: presentedHash, expiresAt: { $gt: new Date() } },
    {
      $set: {
        refreshTokenHash: hashToken(newRefreshToken),
        previousRefreshTokenHash: presentedHash,
        lastUsedAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );

  if (!session) {
    // An already-rotated token was sent again: treat as stolen and end that session.
    const reused = await Session.findOneAndDelete({ previousRefreshTokenHash: presentedHash });
    if (reused) {
      logger.warn('Refresh token reuse detected, session revoked', {
        userId: String(reused.user),
        sessionId: String(reused._id),
      });
    }
    throw ApiError.unauthorized(INVALID_REFRESH);
  }

  const user = await User.findById(session.user);
  if (!user) {
    await Session.deleteOne({ _id: session._id });
    throw ApiError.unauthorized(INVALID_REFRESH);
  }

  return buildAuthResult(user, session, newRefreshToken);
};

/** Ends the current session only (other devices stay logged in). */
const logout = async (sessionId) => {
  await Session.deleteOne({ _id: sessionId });
};

/** Ends every session of the user and invalidates all their access tokens. */
const logoutAll = async (userId) => {
  await Promise.all([
    Session.deleteMany({ user: userId }),
    User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } }),
  ]);
};

module.exports = { register, login, refresh, logout, logoutAll };
