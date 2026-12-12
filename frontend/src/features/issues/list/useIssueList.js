import { useQuery } from '@tanstack/react-query';
import { issuesApi } from '../../../api/issues.api';
import { queryKeys } from '../../../api/queryKeys';

/**
 * One page of the project's issues. While the next page/filters load, the previous
 * page stays on screen (only within the same project).
 */
export function useIssueList(projectId, params) {
  return useQuery({
    queryKey: queryKeys.issues.list(projectId, params),
    queryFn: () => issuesApi.list(projectId, params),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === projectId ? previousData : undefined,
  });
}
