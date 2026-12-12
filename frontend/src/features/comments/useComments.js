import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsApi } from '../../api/comments.api';
import { queryKeys } from '../../api/queryKeys';

export const COMMENTS_PAGE_SIZE = 20;

/** Comments of an issue, oldest first, loaded page by page. */
export function useComments(issueId) {
  return useInfiniteQuery({
    queryKey: queryKeys.comments.list(issueId),
    queryFn: ({ pageParam }) =>
      commentsApi.list(issueId, { page: pageParam, limit: COMMENTS_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
}

export function useAddComment(issueId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content) => commentsApi.add(issueId, content),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issueId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(issueId) });
    },
  });
}

/** Replaces one comment in the cached pages with the server's version. */
const replaceComment = (data, updated) =>
  data && {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      data: page.data.map((comment) => (comment._id === updated._id ? updated : comment)),
    })),
  };

export function useEditComment(issueId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, content }) => commentsApi.edit(commentId, content),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.comments.list(issueId), (data) =>
        replaceComment(data, updated),
      );
    },
    // E.g. 403 (window passed) or 404 (deleted): reload so the list shows the real state.
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(issueId) }),
  });
}

export function useDeleteComment(issueId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId) => commentsApi.remove(commentId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(issueId) }),
  });
}
