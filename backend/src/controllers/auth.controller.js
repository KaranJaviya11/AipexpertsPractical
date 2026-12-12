const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/response');
const { setRefreshCookie, clearRefreshCookie, readRefreshCookie } = require('../utils/cookies');

const clientInfo = (req) => ({
  userAgent: (req.get('user-agent') || '').slice(0, 500) || null,
  ip: req.ip || null,
});

/** Sets the refresh cookie and returns the access token in the body. */
const sendAuthResult = (res, result, message) => {
  setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
  return sendSuccess(res, {
    message,
    data: {
      user: result.user,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresIn: result.expiresIn,
    },
  });
};

const register = async (req, res) => {
  const user = await authService.register(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'Registration successful', data: { user } });
};

const login = async (req, res) => {
  const result = await authService.login(req.validated.body, clientInfo(req));
  return sendAuthResult(res, result, 'Login successful');
};

const refresh = async (req, res) => {
  try {
    const result = await authService.refresh(readRefreshCookie(req));
    return sendAuthResult(res, result, 'Token refreshed');
  } catch (err) {
    // A refresh token that failed is useless; remove it from the browser.
    clearRefreshCookie(res);
    throw err;
  }
};

const logout = async (req, res) => {
  await authService.logout(req.auth.sessionId);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out' });
};

const logoutAll = async (req, res) => {
  await authService.logoutAll(req.user._id);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out from all devices' });
};

const me = (req, res) => sendSuccess(res, { data: { user: req.user } });

module.exports = { register, login, refresh, logout, logoutAll, me };
