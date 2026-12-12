/** Builds app URLs in one place so links stay consistent. */
export const paths = {
  login: () => '/login',
  register: () => '/register',
  dashboard: () => '/',
  projects: () => '/projects',
  users: () => '/users',
  project: (projectId) => `/projects/${projectId}`,
  board: (projectId) => `/projects/${projectId}/board`,
  list: (projectId) => `/projects/${projectId}/list`,
  /**
   * Issue details open over the board (or list) they were opened from.
   * @param {'board'|'list'} from
   */
  issue: (projectId, issueId, from = 'board') => `/projects/${projectId}/${from}/issues/${issueId}`,
};

/**
 * Where to go after login. Only same-app paths are allowed (no "//evil.com"),
 * and never back to the login/register pages.
 */
export const safeRedirectPath = (from) => {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) {
    return paths.dashboard();
  }
  if (from.startsWith(paths.login()) || from.startsWith(paths.register())) {
    return paths.dashboard();
  }
  return from;
};
