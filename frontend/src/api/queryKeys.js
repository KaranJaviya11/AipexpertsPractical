/**
 * Every React Query cache key in one place, so features invalidate the same keys.
 * Broader keys come first: invalidating queryKeys.issues.all(projectId) refreshes
 * the board, the list and every issue of that project.
 */
export const queryKeys = {
  dashboard: () => ['dashboard'],

  users: {
    all: () => ['users'],
    list: (params) => ['users', 'list', params],
  },

  projects: {
    all: () => ['projects'],
    list: (params) => ['projects', 'list', params],
    detail: (projectId) => ['projects', 'detail', projectId],
  },

  issues: {
    all: (projectId) => ['issues', projectId],
    list: (projectId, params) => ['issues', projectId, 'list', params],
    board: (projectId, filters) => ['issues', projectId, 'board', filters],
    column: (projectId, status, filters) => ['issues', projectId, 'column', status, filters],
    detail: (issueId) => ['issue', issueId],
    activity: (issueId) => ['issue', issueId, 'activity'],
  },

  comments: {
    list: (issueId) => ['issue', issueId, 'comments'],
  },
};
