import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { paths } from '../../utils/paths';

/** Shown inside the layout when the user's role may not open a page. */
export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      <ShieldAlert className="size-10 text-amber-500" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold text-slate-900">
        You don&apos;t have access to this page
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        This page is only available to administrators. Ask an admin if you think you need access.
      </p>
      <Link
        to={paths.dashboard()}
        className="mt-6 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Go to dashboard
      </Link>
    </div>
  );
}
