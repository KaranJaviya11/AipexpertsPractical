import { Skeleton, SkeletonGroup } from '../../../components/ui';

/**
 * Horizontal bars, one per item. Each bar is sized against the largest count
 * so small numbers stay visible; the share of the total is shown as a label.
 *
 * @param {{ items: Array<{ value: string, label: string, count: number, barClass: string }>,
 *           emptyText: string }} props
 */
export function BreakdownBars({ items, emptyText }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...items.map((item) => item.count), 0);

  return (
    <div>
      <ul className="space-y-3">
        {items.map(({ value, label, count, barClass }) => {
          const width = max ? Math.max((count / max) * 100, count ? 2 : 0) : 0;
          const share = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={value}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="text-slate-700">{label}</span>
                <span className="text-slate-500 tabular-nums">
                  <span className="font-semibold text-slate-900">{count}</span>
                  <span className="ml-1.5 text-xs">({share}%)</span>
                </span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={count}
              >
                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${width}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      {total === 0 && <p className="mt-4 text-sm text-slate-500">{emptyText}</p>}
    </div>
  );
}

export function BreakdownSkeleton({ rows = 4, label }) {
  return (
    <SkeletonGroup label={label} className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="flex justify-between">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-10" />
          </div>
          <Skeleton className="h-2.5 w-full rounded-full" />
        </div>
      ))}
    </SkeletonGroup>
  );
}
