import clsx from 'clsx';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ErrorBoundary } from 'react-error-boundary';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';

function SectionFallback({ error, resetErrorBoundary, title, className }) {
  return (
    <div
      role="alert"
      className={clsx(
        'flex flex-col items-center justify-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-6 text-center',
        className,
      )}
    >
      <AlertTriangle className="size-6 text-amber-500" aria-hidden="true" />
      <p className="text-sm font-medium text-amber-900">{title}</p>
      {import.meta.env.DEV && error?.message && (
        <p className="max-w-md font-mono text-xs break-words text-amber-800">{error.message}</p>
      )}
      <button
        type="button"
        onClick={resetErrorBoundary}
        className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100"
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

/**
 * Wrap a widget (board column, issue panel, comments, dashboard card, ...) so that if
 * it crashes while rendering, only that box shows an error and the rest of the page
 * keeps working. "Retry" re-renders it and retries its failed queries.
 *
 * @param {{ title?: string, resetKeys?: any[], className?: string }} props
 *   resetKeys: when any value changes (e.g. issueId) the boundary resets itself.
 */
export function SectionErrorBoundary({
  title = 'This section failed to load',
  resetKeys,
  className,
  children,
}) {
  const { reset } = useQueryErrorResetBoundary();

  return (
    <ErrorBoundary
      onReset={reset}
      resetKeys={resetKeys}
      fallbackRender={(props) => <SectionFallback {...props} title={title} className={className} />}
    >
      {children}
    </ErrorBoundary>
  );
}
