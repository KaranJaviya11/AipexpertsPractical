import { api, unwrap, refreshSession } from './axiosClient';

export const authApi = {
  register: async (payload) => unwrap(await api.post('/auth/register', payload)),
  /** @returns {{ user, accessToken, tokenType, expiresIn }} */
  login: async (payload) => unwrap(await api.post('/auth/login', payload)),
  refresh: refreshSession,
  logout: async () => unwrap(await api.post('/auth/logout')),
  logoutAll: async () => unwrap(await api.post('/auth/logout-all')),
  me: async () => unwrap(await api.get('/auth/me')),
};
