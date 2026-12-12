import { AlertTriangle } from 'lucide-react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '../ui';
import { paths } from '../../utils/paths';

/**
 * Shown by React Router (errorElement) when a page crashes while rendering.
 * Used inside the app layout, so the sidebar and menu keep working.
 * In development the error message and stack are shown for debugging.
 */
export function RouteErrorPage({ fullScreen = false }) {
  const error = useRouteError();
  const isResponse = isRouteErrorResponse(error);
  const title = isResponse && error.status === 404 ? 'Page not found' : 'Something went wrong';
  const detail = isResponse ? `${error.status} ${error.statusText}` : error?.message;

  return (
    <div
      role="alert"
      className={
        fullScreen
          ? 'flex min-h-dvh items-center justify-center bg-slate-50 px-4'
          : 'flex min-h-[60dvh] items-center justify-center'
      }
    >
      <div className="w-full max-w-lg text-center">
        <AlertTriangle className="mx-auto size-10 text-amber-500" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">
          This page ran into an unexpected problem. You can try again, or go back to the dashboard.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button onClick={() => window.location.reload()}>Try again</Button>
          <Link
            to={paths.dashboard()}
            className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Go to dashboard
          </Link>
        </div>

        {import.meta.env.DEV && detail && (
          <details className="mt-6 rounded-md border border-slate-200 bg-white p-3 text-left text-xs text-slate-600">
            <summary className="cursor-pointer font-medium">
              Error details (development only)
            </summary>
            <p className="mt-2 font-mono break-words">{detail}</p>
            {error?.stack && (
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap">{error.stack}</pre>
            )}
          </details>
        )}
      </div>
    </div>
  );
}
