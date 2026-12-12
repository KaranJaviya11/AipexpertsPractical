import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { AUTH_STATUS } from '../../context/authContext';
import { paths, safeRedirectPath } from '../../utils/paths';
import { AppShellSkeleton, AuthSkeleton } from './AppShellSkeleton';

/**
 * Only for logged-in users. Others go to /login; the page they asked for is kept
 * in location state so login can send them back to it.
 */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === AUTH_STATUS.CHECKING) {
    return <AppShellSkeleton />;
  }
  if (status === AUTH_STATUS.UNAUTHENTICATED) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to={paths.login()} replace state={{ from }} />;
  }
  return <Outlet />;
}

/** Only for logged-out users (login, register). Logged-in users go to the app. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === AUTH_STATUS.CHECKING) {
    return <AuthSkeleton />;
  }
  if (status === AUTH_STATUS.AUTHENTICATED) {
    return <Navigate to={safeRedirectPath(location.state?.from)} replace />;
  }
  return <Outlet />;
}
