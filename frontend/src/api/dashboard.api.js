import { api, unwrap } from './axiosClient';

export const dashboardApi = {
  stats: async () => unwrap(await api.get('/dashboard/stats')),
};
