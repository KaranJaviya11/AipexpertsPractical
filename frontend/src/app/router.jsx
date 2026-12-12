import { Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { AuthSkeleton } from '../components/layout/AppShellSkeleton';
import { PageSkeleton } from '../components/layout/PageSkeleton';
import { ProjectLayout } from '../components/layout/ProjectLayout';
import { ProtectedRoute, PublicOnlyRoute, RequireRole } from '../components/layout/routeGuards';
import { ROLES } from '../utils/constants';
import { RouteErrorPage } from '../components/errors/RouteErrorPage';

import {
  BoardPage,
  DashboardPage,
  IssueDetailsRoute,
  IssueListPage,
  LoginPage,
  NotFoundPage,
  ProjectDetailsPage,
  ProjectsPage,
  RegisterPage,
  UsersPage,
} from './lazyPages';

/** Wraps a lazy page so a skeleton (never a spinner) shows while its code loads. */
const page = (Component, fallback = <PageSkeleton />) => (
  <Suspense fallback={fallback}>
    <Component />
  </Suspense>
);

/*
 * Route map
 *   Logged out only (PublicOnlyRoute):  /login, /register
 *   Logged in only (ProtectedRoute):
 *     /                                         dashboard
 *     /projects                                 project list
 *     /users                                    user roles (ADMIN only, RequireRole)
 *     /projects/:projectId                      project details + members
 *     /projects/:projectId/board                board
 *     /projects/:projectId/board/issues/:id     issue details over the board
 *     /projects/:projectId/list                 paginated issue list
 *     /projects/:projectId/list/issues/:id      issue details over the list
 *     *                                         404
 *
 * Project access (member or ADMIN) is enforced by the API; ProjectLayout shows its
 * 403/404 message. Render crashes show RouteErrorPage inside the layout.
 */
export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    errorElement: <RouteErrorPage fullScreen />,
    children: [
      { path: '/login', element: page(LoginPage, <AuthSkeleton />) },
      { path: '/register', element: page(RegisterPage, <AuthSkeleton />) },
    ],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorPage fullScreen />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          {
            // Errors in a page render here, inside the layout (sidebar keeps working).
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, element: page(DashboardPage) },
              { path: 'projects', element: page(ProjectsPage) },
              {
                element: <RequireRole roles={[ROLES.ADMIN]} />,
                children: [{ path: 'users', element: page(UsersPage) }],
              },
              {
                path: 'projects/:projectId',
                element: <ProjectLayout />,
                children: [
                  { index: true, element: page(ProjectDetailsPage) },
                  {
                    path: 'board',
                    element: page(BoardPage),
                    children: [{ path: 'issues/:issueId', element: page(IssueDetailsRoute, null) }],
                  },
                  {
                    path: 'list',
                    element: page(IssueListPage),
                    children: [{ path: 'issues/:issueId', element: page(IssueDetailsRoute, null) }],
                  },
                ],
              },
              { path: '*', element: page(NotFoundPage) },
            ],
          },
        ],
      },
    ],
  },
]);
