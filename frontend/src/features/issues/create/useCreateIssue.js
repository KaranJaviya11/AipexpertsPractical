import { useMutation, useQueryClient } from '@tanstack/react-query';
import { issuesApi } from '../../../api/issues.api';
import { queryKeys } from '../../../api/queryKeys';

/** Creates an issue, then refreshes the project's board/list and the dashboard. */
export function useCreateIssue(projectId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => issuesApi.create(projectId, payload),
    // Not awaited: the modal closes at once and the lists refresh in the background.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.all(projectId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() });
    },
  });
}
