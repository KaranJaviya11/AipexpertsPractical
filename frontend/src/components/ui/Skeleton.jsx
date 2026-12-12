import clsx from 'clsx';

/** Grey pulsing block. Size it with Tailwind classes, e.g. <Skeleton className="h-4 w-32" />. */
export function Skeleton({ className }) {
  return (
    <div aria-hidden="true" className={clsx('animate-pulse rounded-md bg-slate-200', className)} />
  );
}

/** Several text-like lines; the last one is shorter. */
export function SkeletonText({ lines = 3, className }) {
  return (
    <div className={clsx('space-y-2', className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={clsx('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

/** Wrapper that announces loading to screen readers while skeletons are shown. */
export function SkeletonGroup({ label = 'Loading', className, children }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={className}>
      {children}
    </div>
  );
}
