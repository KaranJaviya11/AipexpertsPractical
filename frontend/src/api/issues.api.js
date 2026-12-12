import { api, unwrap } from './axiosClient';

/** Drops empty filter values so they are not sent as "?status=". */
const clean = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );

export const issuesApi = {
  /** Page-based list: { data, page, limit, total, totalPages } */
  list: async (projectId, params) =>
    (await api.get(`/projects/${projectId}/issues`, { params: clean(params) })).data,

  /**
   * Board. Without status: all columns. With status (+ cursor): next page of one column.
   * @returns {{ columns: Array<{ status, total, data, hasMore, nextCursor }> }}
   */
  board: async (projectId, params) =>
    unwrap(await api.get(`/projects/${projectId}/board`, { params: clean(params) })),

  get: async (issueId) => unwrap(await api.get(`/issues/${issueId}`)).issue,
  create: async (projectId, payload) =>
    unwrap(await api.post(`/projects/${projectId}/issues`, payload)).issue,
  update: async (issueId, payload) => unwrap(await api.patch(`/issues/${issueId}`, payload)).issue,
  updateStatus: async (issueId, status) =>
    unwrap(await api.patch(`/issues/${issueId}/status`, { status })).issue,
  remove: async (issueId) => unwrap(await api.delete(`/issues/${issueId}`)),

  /** Paginated activity, newest first */
  activity: async (issueId, params) =>
    (await api.get(`/issues/${issueId}/activity`, { params })).data,
};
