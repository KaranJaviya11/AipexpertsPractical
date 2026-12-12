import { Skeleton, SkeletonGroup } from '../ui';

/** Layout-shaped placeholder shown while the session is being restored. */
export function AppShellSkeleton() {
  return (
    <SkeletonGroup label="Loading Mini JIRA" className="min-h-dvh">
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col lg:gap-3 lg:border-r lg:border-slate-200 lg:bg-white lg:p-5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="mt-4 h-9" />
        <Skeleton className="h-9" />
      </div>
      <div className="lg:pl-60">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-7 w-28 lg:invisible" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="mx-auto max-w-[1600px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      </div>
    </SkeletonGroup>
  );
}

/** Card-shaped placeholder for the login/register pages. */
export function AuthSkeleton() {
  return (
    <SkeletonGroup
      label="Loading"
      className="flex min-h-dvh items-center justify-center bg-slate-50 px-4"
    >
      <div className="w-full max-w-sm space-y-4 sm:max-w-md">
        <Skeleton className="mx-auto size-10" />
        <Skeleton className="mx-auto h-7 w-56" />
        <Skeleton className="h-72" />
      </div>
    </SkeletonGroup>
  );
}
