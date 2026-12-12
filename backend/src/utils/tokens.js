const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const JWT_ALGORITHM = 'HS256';

/**
 * Signs a short-lived access token.
 * Payload: sub (user id), sid (session id), ver (token version). No role — it is read
 * from the database on every request.
 */
const signAccessToken = ({ userId, sessionId, tokenVersion }) =>
  jwt.sign({ sid: String(sessionId), ver: tokenVersion }, env.jwt.accessSecret, {
    subject: String(userId),
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
    expiresIn: env.jwt.accessExpiresIn,
    algorithm: JWT_ALGORITHM,
  });

/** Verifies signature, algorithm, issuer, audience and expiry. Throws jsonwebtoken errors. */
const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwt.accessSecret, {
    algorithms: [JWT_ALGORITHM],
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });

/** Opaque, random refresh token (not a JWT). */
const generateRefreshToken = () => crypto.randomBytes(48).toString('base64url');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { signAccessToken, verifyAccessToken, generateRefreshToken, hashToken };
