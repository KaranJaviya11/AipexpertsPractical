import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { ProjectLayout } from '../components/layout/ProjectLayout';
import { ProtectedRoute, PublicOnlyRoute } from '../components/layout/routeGuards';
import { RouteErrorPage } from '../components/errors/RouteErrorPage';
import LoginPage from '../features/auth/LoginPage';
import RegisterPage from '../features/auth/RegisterPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import ProjectsPage from '../features/projects/ProjectsPage';
import ProjectDetailsPage from '../features/projects/ProjectDetailsPage';
import BoardPage from '../features/issues/BoardPage';
import IssueListPage from '../features/issues/IssueListPage';
import IssueDetailsRoute from '../features/issues/IssueDetailsRoute';
import NotFoundPage from '../features/misc/NotFoundPage';

/*
 * Route map
 *   Logged out only (PublicOnlyRoute):  /login, /register
 *   Logged in only (ProtectedRoute):
 *     /                                         dashboard
 *     /projects                                 project list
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
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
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
              { index: true, element: <DashboardPage /> },
              { path: 'projects', element: <ProjectsPage /> },
              {
                path: 'projects/:projectId',
                element: <ProjectLayout />,
                children: [
                  { index: true, element: <ProjectDetailsPage /> },
                  {
                    path: 'board',
                    element: <BoardPage />,
                    children: [{ path: 'issues/:issueId', element: <IssueDetailsRoute /> }],
                  },
                  {
                    path: 'list',
                    element: <IssueListPage />,
                    children: [{ path: 'issues/:issueId', element: <IssueDetailsRoute /> }],
                  },
                ],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
