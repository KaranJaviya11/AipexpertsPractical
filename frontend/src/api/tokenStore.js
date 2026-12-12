/**
 * Keeps the access token in memory only (never in localStorage/sessionStorage).
 * After a page reload it is empty and the app restores it with POST /auth/refresh,
 * which uses the httpOnly refresh cookie.
 */
let accessToken = null;
const sessionEndedListeners = new Set();

export const tokenStore = {
  get: () => accessToken,
  set: (token) => {
    accessToken = token;
  },
  clear: () => {
    accessToken = null;
  },
};

/** Called when the session cannot be refreshed any more (AuthContext logs the user out). */
export const onSessionEnded = (listener) => {
  sessionEndedListeners.add(listener);
  return () => sessionEndedListeners.delete(listener);
};

export const notifySessionEnded = () => {
  sessionEndedListeners.forEach((listener) => listener());
};
