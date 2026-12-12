import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { issuesApi } from '../../../api/issues.api';
import { queryKeys } from '../../../api/queryKeys';
import { getErrorMessage } from '../../../utils/apiError';
import { BOARD_PAGE_SIZE } from '../../../utils/constants';
import { insertCard, removeCard } from './columnCache';

/**
 * First page of all 4 columns in one request. Only used to seed the column
 * queries; while new filters load, the previous board stays on screen.
 */
export function useBoardQuery(projectId, filters) {
  return useQuery({
    queryKey: queryKeys.issues.board(projectId, filters),
    queryFn: () => issuesApi.board(projectId, { limit: BOARD_PAGE_SIZE, ...filters }),
    placeholderData: keepPreviousData,
  });
}

/**
 * One column with infinite scroll. Starts from the board response (no extra
 * request); "load more" and refetches ask for this column only.
 */
export function useBoardColumn(projectId, status, filters, seed, seedUpdatedAt) {
  return useInfiniteQuery({
    queryKey: queryKeys.issues.column(projectId, status, filters),
    queryFn: async ({ pageParam }) => {
      const { columns } = await issuesApi.board(projectId, {
        ...filters,
        status,
        cursor: pageParam ?? undefined,
        limit: BOARD_PAGE_SIZE,
      });
      return columns[0];
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
    initialData: seed ? { pages: [seed], pageParams: [null] } : undefined,
    initialDataUpdatedAt: seedUpdatedAt,
  });
}

/**
 * Moves a card to another column: updates both column caches at once, then saves.
 * On error the move is undone and the backend message is shown.
 */
export function useMoveIssue(projectId, filters) {
  const queryClient = useQueryClient();
  const columnKey = (status) => queryKeys.issues.column(projectId, status, filters);

  const move = (issue, from, to) => {
    queryClient.setQueryData(columnKey(from), (data) => removeCard(data, issue._id));
    queryClient.setQueryData(columnKey(to), (data) => insertCard(data, { ...issue, status: to }));
  };

  return useMutation({
    mutationFn: ({ issue, to }) => issuesApi.updateStatus(issue._id, to),
    onMutate: async ({ issue, from, to }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: columnKey(from) }),
        queryClient.cancelQueries({ queryKey: columnKey(to) }),
      ]);
      move(issue, from, to);
    },
    // Undo with the opposite move (not a snapshot), so other moves made meanwhile stay.
    onError: (error, { issue, from, to }) => {
      move(issue, to, from);
      toast.error(getErrorMessage(error, 'Could not move the issue'));
      // The card may be out of date (e.g. reassigned meanwhile): reload these two columns.
      queryClient.invalidateQueries({ queryKey: columnKey(from) });
      queryClient.invalidateQueries({ queryKey: columnKey(to) });
    },
    onSuccess: (_issue, { issue }) => {
      // The board is already right; refresh only the views that show this issue elsewhere.
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.list(projectId).slice(0, -1) });
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.detail(issue._id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issue._id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() });
    },
  });
}
