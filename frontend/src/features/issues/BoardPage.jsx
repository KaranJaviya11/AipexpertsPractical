import { Outlet } from 'react-router';
import { Skeleton, SkeletonGroup } from '../../components/ui';
import { ISSUE_STATUSES } from '../../utils/constants';

// Placeholder: the board is built in F4. Keep the <Outlet />: issue details open over the board.
export default function BoardPage() {
  return (
    <>
      <SkeletonGroup
        label="Loading board"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0"
      >
        {ISSUE_STATUSES.map((status) => (
          <div
            key={status.value}
            className="w-[85%] shrink-0 snap-start space-y-3 rounded-lg bg-slate-100 p-3 sm:w-[calc(50%-0.5rem)] lg:w-auto"
          >
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {status.label}
            </p>
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-24 bg-white" />
            ))}
          </div>
        ))}
      </SkeletonGroup>
      <Outlet />
    </>
  );
}
