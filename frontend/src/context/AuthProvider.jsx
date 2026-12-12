import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi } from '../api/auth.api';
import { onSessionEnded, tokenStore } from '../api/tokenStore';
import { AUTH_STATUS, AuthContext } from './authContext';

/**
 * Holds the logged-in user. The access token itself lives in memory in tokenStore.
 *
 * On first load the session is restored with POST /auth/refresh (httpOnly cookie).
 * Route guards read `status` to decide what to render.
 */
export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ status: AUTH_STATUS.CHECKING, user: null });

  const setAuthenticated = useCallback(
    (user) => setState({ status: AUTH_STATUS.AUTHENTICATED, user }),
    [],
  );

  /** Clears everything kept for the current user (token + cached API data). */
  const clearSession = useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
    setState({ status: AUTH_STATUS.UNAUTHENTICATED, user: null });
  }, [queryClient]);

  // Restore the session once on page load. refresh() is shared, so React StrictMode's
  // double effect still sends only one request.
  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const { user } = await authApi.refresh();
        if (active) {
          setAuthenticated(user);
        }
      } catch {
        if (active) {
          tokenStore.clear();
          setState({ status: AUTH_STATUS.UNAUTHENTICATED, user: null });
        }
      }
    };
    restore();
    return () => {
      active = false;
    };
  }, [setAuthenticated]);

  // The API client reports when a refresh fails mid-session (expired, revoked, logged out elsewhere).
  useEffect(
    () =>
      onSessionEnded(() => {
        clearSession();
        toast.error('Your session has ended. Please log in again.');
      }),
    [clearSession],
  );

  const login = useCallback(
    async ({ email, password }) => {
      const { user, accessToken } = await authApi.login({ email, password });
      queryClient.clear(); // never show data cached for a previous user
      tokenStore.set(accessToken);
      setAuthenticated(user);
      return user;
    },
    [queryClient, setAuthenticated],
  );

  /** Creates the account (always MEMBER) and logs straight in. */
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password });
      return login({ email, password });
    },
    [login],
  );

  const logout = useCallback(
    async ({ allDevices = false } = {}) => {
      try {
        await (allDevices ? authApi.logoutAll() : authApi.logout());
      } catch {
        // The local session is cleared even if the server call fails.
      } finally {
        clearSession();
      }
    },
    [clearSession],
  );

  const value = useMemo(
    () => ({
      status: state.status,
      user: state.user,
      isAuthenticated: state.status === AUTH_STATUS.AUTHENTICATED,
      login,
      register,
      logout,
    }),
    [state, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
