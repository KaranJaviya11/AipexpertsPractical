import { api, unwrap } from './axiosClient';

export const commentsApi = {
  /** Paginated, oldest first: { data, page, limit, total, totalPages } */
  list: async (issueId, params) => (await api.get(`/issues/${issueId}/comments`, { params })).data,
  add: async (issueId, content) =>
    unwrap(await api.post(`/issues/${issueId}/comments`, { content })).comment,
  edit: async (commentId, content) =>
    unwrap(await api.patch(`/comments/${commentId}`, { content })).comment,
  remove: async (commentId) => unwrap(await api.delete(`/comments/${commentId}`)),
};
