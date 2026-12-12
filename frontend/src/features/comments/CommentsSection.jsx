import { MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  SkeletonGroup,
  SkeletonText,
} from '../../components/ui';
import { CommentForm } from './CommentForm';
import { CommentItem } from './CommentItem';
import { useAddComment, useComments } from './useComments';
import { useNow } from './useNow';

/** Upper bound of pages loaded in one go after posting, to reveal the new comment. */
const MAX_PAGES_TO_REVEAL = 10;

function CommentsSkeleton({ rows = 3 }) {
  return (
    <SkeletonGroup label="Loading comments" className="space-y-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <SkeletonText lines={2} />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Comments of an issue (oldest first, "Load more"), plus the add-comment form. */
export function CommentsSection({ issueId }) {
  const now = useNow(30 * 1000);
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useComments(issueId);
  const addComment = useAddComment(issueId);

  const onAdd = async (content) => {
    await addComment.mutateAsync(content);
    toast.success('Comment added');
    // The new comment is the last one: load the remaining pages so it is visible.
    let result = await fetchNextPage();
    for (let i = 0; result.hasNextPage && i < MAX_PAGES_TO_REVEAL; i += 1) {
      result = await fetchNextPage();
    }
  };

  const comments = data?.pages.flatMap((page) => page.data) ?? [];
  const total = data?.pages.at(-1)?.total ?? 0;
  const remaining = Math.max(0, total - comments.length);

  let list;
  if (isPending) {
    list = <CommentsSkeleton />;
  } else if (isError) {
    list = <ErrorState error={error} onRetry={refetch} title="Could not load the comments" />;
  } else if (comments.length === 0) {
    list = (
      <EmptyState
        icon={MessageSquare}
        title="No comments yet"
        description="Start the conversation below."
        className="py-6"
      />
    );
  } else {
    list = (
      <>
        <ol className="space-y-5" aria-label={`${total} comments`}>
          {comments.map((comment) => (
            <CommentItem key={comment._id} comment={comment} issueId={issueId} now={now} />
          ))}
        </ol>
        {isFetchingNextPage && <CommentsSkeleton rows={2} />}
        {hasNextPage && !isFetchingNextPage && (
          <Button variant="secondary" size="sm" onClick={() => fetchNextPage()}>
            Load more comments ({remaining})
          </Button>
        )}
      </>
    );
  }

  return (
    <div className="space-y-5">
      {list}
      <div className="border-t border-slate-200 pt-4">
        <CommentForm
          label="Add a comment"
          placeholder="Add a comment…"
          submitLabel="Comment"
          resetOnSuccess
          onSubmit={onAdd}
        />
      </div>
    </div>
  );
}
