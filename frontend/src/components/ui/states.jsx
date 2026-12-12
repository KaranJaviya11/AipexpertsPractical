import clsx from 'clsx';
import { AlertTriangle, Inbox } from 'lucide-react';
import { Button } from './Button';
import { getErrorMessage } from '../../utils/apiError';

/** Shown when a list or section has no data. */
export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 px-4 py-10 text-center',
        className,
      )}
    >
      <Icon className="size-8 text-slate-400" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Shown when loading a section failed; offers a retry. */
export function ErrorState({ error, onRetry, title = 'Could not load this', className }) {
  return (
    <div
      role="alert"
      className={clsx(
        'flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-8 text-center',
        className,
      )}
    >
      <AlertTriangle className="size-7 text-red-500" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-red-800">{title}</p>
      <p className="mt-1 max-w-md text-sm text-red-700">{getErrorMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
