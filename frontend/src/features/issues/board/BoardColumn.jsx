import clsx from 'clsx';
import { useDroppable } from '@dnd-kit/core';
import { Button, Skeleton, SkeletonGroup } from '../../../components/ui';
import { useInfiniteScroll } from '../../../hooks/useInfiniteScroll';
import { usePermissions } from '../../../hooks/usePermissions';
import { columnCards, columnTotal } from './columnCache';
import { IssueCard } from './IssueCard';
import { useBoardColumn } from './useBoard';

/** Width/snap of a column: ~85% on phones, 2 visible on tablets, 4-column grid on laptops. */
export const columnShellClass =
  'flex w-[85%] shrink-0 snap-start flex-col rounded-lg bg-slate-100 md:w-[calc(50%-0.5rem)] lg:w-auto lg:min-w-0';

/** Each column scrolls on its own, so the page does not grow with the cards. */
export const columnBodyClass =
  'max-h-[max(22rem,calc(100dvh-20rem))] relative min-h-32 space-y-2 overflow-x-hidden overflow-y-auto px-2 pb-2';

export function ColumnHeader({ status, total }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-3 pb-2">
      <span className={clsx('size-2 rounded-full', status.dot)} aria-hidden="true" />
      <h2 className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
        {status.label}
      </h2>
      {total !== undefined && (
        <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
          {total}
        </span>
      )}
    </div>
  );
}

export function CardSkeletons({ count, label = 'Loading issues' }) {
  return (
    <SkeletonGroup label={label} className="space-y-2">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-24 bg-white" />
      ))}
    </SkeletonGroup>
  );
}

export function BoardColumn({ projectId, status, filters, seed, seedUpdatedAt, onOpen }) {
  const can = usePermissions();
  const query = useBoardColumn(projectId, status.value, filters, seed, seedUpdatedAt);
  const { setNodeRef, isOver, active } = useDroppable({ id: status.value });
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;

  const sentinelRef = useInfiniteScroll({
    onLoadMore: fetchNextPage,
    enabled: Boolean(hasNextPage) && !isFetchingNextPage && !isFetchNextPageError,
  });

  const cards = columnCards(query.data);
  const isTarget = isOver && active?.data.current?.status !== status.value;

  return (
    <section
      ref={setNodeRef}
      aria-label={`${status.label} column`}
      className={clsx(
        columnShellClass,
        'transition-colors',
        isTarget && 'bg-blue-50 ring-2 ring-blue-400',
      )}
    >
      <ColumnHeader status={status} total={query.data ? columnTotal(query.data) : undefined} />
      <div className={columnBodyClass}>
        {query.isPending ? (
          <CardSkeletons count={3} />
        ) : cards.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">
            No issues
          </p>
        ) : (
          <ul className="space-y-2">
            {cards.map((issue) => (
              <li key={issue._id}>
                <IssueCard
                  issue={issue}
                  status={status.value}
                  canMove={can.moveIssue(issue)}
                  onOpen={onOpen}
                />
              </li>
            ))}
          </ul>
        )}

        {isFetchingNextPage && <CardSkeletons count={2} label="Loading more issues" />}
        {isFetchNextPageError && (
          <div className="py-2 text-center">
            <p className="text-sm text-red-600">Could not load more issues.</p>
            <Button variant="ghost" size="sm" onClick={() => fetchNextPage()}>
              Try again
            </Button>
          </div>
        )}
        <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      </div>
    </section>
  );
}
