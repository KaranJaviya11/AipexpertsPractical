import { Skeleton, SkeletonGroup, SkeletonText } from '../../../components/ui';

/** Same shape as the loaded panel, so nothing jumps when the issue arrives. */
export function IssueDetailsSkeleton() {
  return (
    <SkeletonGroup
      label="Loading issue"
      className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_13rem]"
    >
      <div className="space-y-5">
        <Skeleton className="h-7 w-3/4" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <SkeletonText lines={4} />
        </div>
      </div>
      <div className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9" />
          </div>
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <SkeletonText lines={2} className="flex-1" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}
