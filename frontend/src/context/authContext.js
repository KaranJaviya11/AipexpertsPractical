import { createContext } from 'react';

/**
 * status:
 * - 'checking'        restoring the session from the refresh cookie (first load)
 * - 'authenticated'   user is logged in, access token is in memory
 * - 'unauthenticated' no session
 */
export const AUTH_STATUS = Object.freeze({
  CHECKING: 'checking',
  AUTHENTICATED: 'authenticated',
  UNAUTHENTICATED: 'unauthenticated',
});

export const AuthContext = createContext(null);
