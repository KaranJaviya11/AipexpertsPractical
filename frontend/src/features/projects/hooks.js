import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '../../api/projects.api';
import { queryKeys } from '../../api/queryKeys';
import { usersApi } from '../../api/users.api';

/** Drops empty values so they are not sent as "?search=". */
const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

/** Paginated project list. Keeps the previous page on screen while the next one loads. */
export function useProjects(params) {
  const cleaned = cleanParams(params);
  return useQuery({
    queryKey: queryKeys.projects.list(cleaned),
    queryFn: () => projectsApi.list(cleaned),
    placeholderData: keepPreviousData,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: projectsApi.create,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() }),
      ]);
    },
  });
}

export function useUpdateProject(projectId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => projectsApi.update(projectId, payload),
    onSuccess: async () => {
      // projects.all() is a prefix of projects.detail(id), so both are refreshed.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(projectId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() }),
      ]);
    },
  });
}

/** Shared success handler for member changes: the API returns the updated project. */
const useMemberMutation = (projectId, mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (project) => {
      if (project) {
        queryClient.setQueryData(queryKeys.projects.detail(projectId), project);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() }),
      ]);
    },
  });
};

export function useAddMember(projectId) {
  return useMemberMutation(projectId, (userId) => projectsApi.addMember(projectId, userId));
}

export function useRemoveMember(projectId) {
  return useMemberMutation(projectId, (userId) => projectsApi.removeMember(projectId, userId));
}

/** User search for the "Add member" dialog (ADMIN/MANAGER only on the backend). */
/** Users fetched per search. Existing members are filtered out on the client. */
export const USER_SEARCH_LIMIT = 50;

export function useUserSearch(search, { enabled = true } = {}) {
  const params = cleanParams({ search: search.trim(), limit: USER_SEARCH_LIMIT });
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => usersApi.list(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
