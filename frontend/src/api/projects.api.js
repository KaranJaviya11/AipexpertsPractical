import { api, unwrap } from './axiosClient';

export const projectsApi = {
  /** Paginated: { data, page, limit, total, totalPages } */
  list: async (params) => (await api.get('/projects', { params })).data,
  get: async (projectId) => unwrap(await api.get(`/projects/${projectId}`)).project,
  create: async (payload) => unwrap(await api.post('/projects', payload)).project,
  update: async (projectId, payload) =>
    unwrap(await api.patch(`/projects/${projectId}`, payload)).project,
  addMember: async (projectId, userId) =>
    unwrap(await api.post(`/projects/${projectId}/members`, { userId })).project,
  removeMember: async (projectId, userId) =>
    unwrap(await api.delete(`/projects/${projectId}/members/${userId}`)).project,
};
