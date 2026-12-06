import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { AppLayout } from '@/components/layout/app-layout';
import { GuestOnly, RequireAuth } from '@/features/auth/components/route-guards';
import { RouteErrorBoundary } from './route-error-boundary';

// Route-level code splitting: each page ships in its own chunk.
const LoginPage = lazy(() => import('@/features/auth/pages/login-page'));
const RegisterPage = lazy(() => import('@/features/auth/pages/register-page'));
const WorkspacesPage = lazy(() => import('@/features/workspaces/pages/workspaces-page'));
const WorkspacePage = lazy(() => import('@/features/workspaces/pages/workspace-page'));
const BoardPage = lazy(() => import('@/features/tasks/pages/board-page'));
const NotFoundPage = lazy(() => import('./not-found-page'));

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <Navigate to="/workspaces" replace /> },
              { path: '/workspaces', element: <WorkspacesPage /> },
              { path: '/w/:workspaceId', element: <WorkspacePage /> },
              { path: '/w/:workspaceId/p/:projectId', element: <BoardPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
