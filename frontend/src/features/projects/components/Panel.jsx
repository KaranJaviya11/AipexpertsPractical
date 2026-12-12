import clsx from 'clsx';
import { useId } from 'react';

/** White panel with a heading and an optional action on the right. */
export function Panel({ title, action, className, children }) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={clsx('min-w-0 rounded-lg border border-slate-200 bg-white p-4 sm:p-5', className)}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
