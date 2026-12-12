import { useQuery } from '@tanstack/react-query';
import { projectsApi } from '../../api/projects.api';
import { queryKeys } from '../../api/queryKeys';

/**
 * Project details with members. Shared by the project details page, the board
 * (title, member list for assignee/filters) and issue details.
 */
export function useProject(projectId) {
  return useQuery({
    queryKey: queryKeys.projects.detail(projectId),
    queryFn: () => projectsApi.get(projectId),
    enabled: Boolean(projectId),
  });
}
