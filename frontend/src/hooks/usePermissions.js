import { useMemo } from 'react';
import { permissions } from '../utils/permissions';
import { useAuth } from './useAuth';

/**
 * Permission checks bound to the logged-in user, e.g.
 *   const can = usePermissions();
 *   can.manageProjects;           // boolean
 *   can.editIssue(issue);         // boolean
 * Only for showing/hiding UI; the backend checks every request.
 */
export function usePermissions() {
  const { user } = useAuth();

  return useMemo(
    () => ({
      manageProjects: permissions.canManageProjects(user),
      listUsers: permissions.canListUsers(user),
      changeRoles: permissions.canChangeRoles(user),
      createIssue: permissions.canCreateIssue(user),
      assignToOthers: permissions.canAssignToOthers(user),
      changeAssignee: permissions.canChangeAssignee(user),
      deleteIssue: permissions.canDeleteIssue(user),
      comment: permissions.canComment(user),
      editIssue: (issue) => permissions.canEditIssue(user, issue),
      moveIssue: (issue) => permissions.canMoveIssue(user, issue),
      editComment: (comment) => permissions.canEditComment(user, comment),
      deleteComment: (comment) => permissions.canDeleteComment(user, comment),
    }),
    [user],
  );
}
