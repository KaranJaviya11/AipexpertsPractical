import clsx from 'clsx';
import { useId } from 'react';

/** White panel with a heading, used for every dashboard block. */
export function DashboardCard({ title, action, className, children }) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={clsx('rounded-lg border border-slate-200 bg-white p-4 sm:p-5', className)}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
