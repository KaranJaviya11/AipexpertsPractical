import axios from 'axios';
import { env } from '../config/env';
import { tokenStore, notifySessionEnded } from './tokenStore';

const baseConfig = {
  baseURL: env.apiBaseUrl,
  withCredentials: true, // send the httpOnly refresh cookie
  timeout: 15000,
};

/** Main client: adds the access token and refreshes it once when it has expired. */
export const api = axios.create(baseConfig);

/** Separate client for /auth/refresh, so the refresh call never triggers itself. */
const refreshClient = axios.create(baseConfig);

// Requests that must not trigger a refresh-and-retry on 401.
const NO_RETRY_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

let refreshPromise = null;

/**
 * Gets a new access token using the refresh cookie.
 * All callers share one request: the backend rotates the refresh token, so two
 * parallel refreshes would look like token reuse and end the session.
 *
 * @returns {Promise<{ user, accessToken, expiresIn }>}
 */
export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh')
      .then((res) => {
        const { data } = res.data;
        tokenStore.set(data.accessToken);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const isAuthCall = NO_RETRY_PATHS.some((path) => config?.url?.startsWith(path));

    if (response?.status !== 401 || !config || config._retried || isAuthCall) {
      throw error;
    }

    try {
      await refreshSession();
    } catch {
      tokenStore.clear();
      notifySessionEnded();
      throw error;
    }

    config._retried = true;
    config.headers.Authorization = `Bearer ${tokenStore.get()}`;
    return api(config);
  },
);

/** Unwraps the backend's { success, message, data } envelope. */
export const unwrap = (response) => response.data.data;
