import { api, unwrap } from './axiosClient';

export const usersApi = {
  /** Paginated: { data, page, limit, total, totalPages } */
  list: async (params) => (await api.get('/users', { params })).data,
  changeRole: async (userId, role) => unwrap(await api.patch(`/users/${userId}/role`, { role })),
};
