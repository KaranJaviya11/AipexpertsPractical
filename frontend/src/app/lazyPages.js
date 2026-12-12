import { lazy } from 'react';

// Each page is its own chunk, downloaded the first time it is opened.
export const LoginPage = lazy(() => import('../features/auth/LoginPage'));
export const RegisterPage = lazy(() => import('../features/auth/RegisterPage'));
export const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
export const ProjectsPage = lazy(() => import('../features/projects/ProjectsPage'));
export const ProjectDetailsPage = lazy(() => import('../features/projects/ProjectDetailsPage'));
export const BoardPage = lazy(() => import('../features/issues/BoardPage'));
export const IssueListPage = lazy(() => import('../features/issues/IssueListPage'));
export const IssueDetailsRoute = lazy(() => import('../features/issues/IssueDetailsRoute'));
export const UsersPage = lazy(() => import('../features/users/UsersPage'));
export const NotFoundPage = lazy(() => import('../features/misc/NotFoundPage'));
