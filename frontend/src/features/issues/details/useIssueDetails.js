import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { issuesApi } from '../../../api/issues.api';
import { queryKeys } from '../../../api/queryKeys';

/** Issue details (assignee and reporter populated). */
export function useIssue(issueId) {
  return useQuery({
    queryKey: queryKeys.issues.detail(issueId),
    queryFn: () => issuesApi.get(issueId),
    enabled: Boolean(issueId),
  });
}

/**
 * Refreshes everything that shows this issue after a change: activity, board, list
 * and dashboard. The detail cache itself is updated from the response.
 */
const useRefreshIssueViews = () => {
  const queryClient = useQueryClient();
  return (issue) => {
    queryClient.setQueryData(queryKeys.issues.detail(issue._id), issue);
    queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issue._id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.issues.all(issue.project) });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() });
  };
};

/**
 * Updates one or more fields. `status` alone goes through PATCH /issues/:id/status,
 * like drag and drop on the board.
 */
export function useUpdateIssue(issueId) {
  const refresh = useRefreshIssueViews();
  return useMutation({
    mutationFn: (changes) => {
      const keys = Object.keys(changes);
      if (keys.length === 1 && keys[0] === 'status') {
        return issuesApi.updateStatus(issueId, changes.status);
      }
      return issuesApi.update(issueId, changes);
    },
    onSuccess: refresh,
  });
}

/** Deletes the issue (ADMIN). Callbacks are on the hook so they run after the drawer closes. */
export function useDeleteIssue(issue) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => issuesApi.remove(issue._id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.issues.detail(issue._id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.all(issue.project) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() });
    },
  });
}
