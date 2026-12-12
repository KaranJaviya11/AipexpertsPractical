import { Skeleton, SkeletonGroup } from '../ui';

/** Generic page placeholder shown while a page's code is being downloaded. */
export function PageSkeleton() {
  return (
    <SkeletonGroup label="Loading page" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    </SkeletonGroup>
  );
}
