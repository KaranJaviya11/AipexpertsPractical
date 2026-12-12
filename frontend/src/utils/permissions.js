import { ROLES, COMMENT_EDIT_WINDOW_MS } from './constants';

/*
 * UI-side copy of the backend permission rules, used only to show or hide actions.
 * The backend checks every request again.
 */

const idOf = (value) => (value && typeof value === 'object' ? value._id : value) ?? null;
const sameId = (a, b) => Boolean(a) && Boolean(b) && String(idOf(a)) === String(idOf(b));

export const isAdmin = (user) => user?.role === ROLES.ADMIN;
export const isManagerOrAdmin = (user) =>
  user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;

export const permissions = {
  /** Create/update projects, add/remove members. */
  canManageProjects: (user) => isAdmin(user),
  canListUsers: (user) => isManagerOrAdmin(user),
  canChangeRoles: (user) => isAdmin(user),

  canCreateIssue: (user) => Boolean(user),
  /** MEMBER may only leave the issue unassigned or assign it to themselves. */
  canAssignToOthers: (user) => isManagerOrAdmin(user),
  /** ADMIN/MANAGER any issue; MEMBER only issues assigned to them. */
  canEditIssue: (user, issue) => isManagerOrAdmin(user) || sameId(issue?.assignee, user?._id),
  canMoveIssue: (user, issue) => isManagerOrAdmin(user) || sameId(issue?.assignee, user?._id),
  canChangeAssignee: (user) => isManagerOrAdmin(user),
  canDeleteIssue: (user) => isAdmin(user),

  canComment: (user) => Boolean(user),
  /** Author only, within the edit window after posting. */
  canEditComment: (user, comment, now = Date.now()) =>
    sameId(comment?.author, user?._id) &&
    now - new Date(comment.createdAt).getTime() <= COMMENT_EDIT_WINDOW_MS,
  canDeleteComment: (user, comment) => isAdmin(user) || sameId(comment?.author, user?._id),
};
