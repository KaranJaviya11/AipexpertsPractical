import { useInfiniteQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { issuesApi } from '../../../api/issues.api';
import { queryKeys } from '../../../api/queryKeys';
import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  SkeletonGroup,
  SkeletonText,
} from '../../../components/ui';
import { formatDateTime, formatRelative } from '../../../utils/format';

const PAGE_SIZE = 10;

const nextPage = (last) => (last.page < last.totalPages ? last.page + 1 : undefined);

function ActivitySkeleton({ rows = 3 }) {
  return (
    <SkeletonGroup label="Loading activity" className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-6 shrink-0 rounded-full" />
          <SkeletonText lines={2} className="flex-1" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Issue history, newest first, loaded page by page. */
export function IssueActivity({ issueId }) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: queryKeys.issues.activity(issueId),
    queryFn: ({ pageParam }) => issuesApi.activity(issueId, { page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
  });

  if (isPending) {
    return <ActivitySkeleton />;
  }
  if (isError) {
    return <ErrorState error={error} onRetry={refetch} title="Could not load the activity" />;
  }

  const entries = data.pages.flatMap((page) => page.data);
  if (entries.length === 0) {
    return <EmptyState icon={History} title="No activity yet" />;
  }

  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        {entries.map((entry) => (
          <li key={entry._id} className="flex gap-3">
            <Avatar user={entry.actor} size="xs" className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-sm break-words text-slate-800">{entry.message}</p>
              <time
                dateTime={entry.createdAt}
                title={formatDateTime(entry.createdAt)}
                className="text-xs text-slate-500"
              >
                {formatRelative(entry.createdAt)}
              </time>
            </div>
          </li>
        ))}
      </ol>
      {isFetchingNextPage && <ActivitySkeleton rows={2} />}
      {hasNextPage && !isFetchingNextPage && (
        <Button variant="secondary" size="sm" onClick={() => fetchNextPage()}>
          Load more
        </Button>
      )}
    </div>
  );
}
