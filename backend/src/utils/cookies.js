const env = require('../config/env');

// Only auth endpoints (refresh, logout) ever receive the refresh cookie.
const REFRESH_COOKIE_PATH = '/api/auth';

const baseOptions = () => ({
  httpOnly: true,
  secure: env.refreshToken.cookieSecure,
  sameSite: env.refreshToken.cookieSameSite,
  path: REFRESH_COOKIE_PATH,
});

const setRefreshCookie = (res, token, expiresAt) => {
  res.cookie(env.refreshToken.cookieName, token, {
    ...baseOptions(),
    maxAge: Math.max(new Date(expiresAt).getTime() - Date.now(), 0),
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(env.refreshToken.cookieName, baseOptions());
};

const readRefreshCookie = (req) => req.cookies?.[env.refreshToken.cookieName];

module.exports = { setRefreshCookie, clearRefreshCookie, readRefreshCookie };
