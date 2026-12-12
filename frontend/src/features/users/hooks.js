import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api/users.api';
import { queryKeys } from '../../api/queryKeys';

const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

/** Paginated user list; keeps the previous page on screen while the next one loads. */
export function useUsers(params) {
  const cleaned = cleanParams(params);
  return useQuery({
    queryKey: queryKeys.users.list(cleaned),
    queryFn: () => usersApi.list(cleaned),
    placeholderData: keepPreviousData,
  });
}

/**
 * Changes a user's role (ADMIN). The backend logs that user out everywhere.
 * Role badges also appear in project member lists, so those are refreshed too.
 */
export function useChangeRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) => usersApi.changeRole(userId, role),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() }),
      ]),
    // e.g. 404 when the user was deleted meanwhile: reload so the list is current again.
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all() }),
  });
}
