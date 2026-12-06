import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import type { UserDto } from '@taskflow/shared';
import { useAuthStore } from '@/stores/auth.store';
import { GuestOnly, RequireAuth } from './route-guards';

const user: UserDto = {
  id: 'u1',
  name: 'Aly',
  email: 'aly@example.com',
  avatarUrl: null,
  createdAt: new Date().toISOString(),
};

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { element: <GuestOnly />, children: [{ path: '/login', element: <p>login page</p> }] },
      {
        element: <RequireAuth />,
        children: [{ path: '/workspaces', element: <p>private page</p> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
}

describe('route guards', () => {
  beforeEach(() => useAuthStore.setState({ status: 'loading', user: null, accessToken: null }));

  it('shows a spinner while the session is being restored', () => {
    renderAt('/workspaces');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('redirects anonymous users to login', () => {
    useAuthStore.getState().clearSession();
    renderAt('/workspaces');
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('lets authenticated users in', () => {
    useAuthStore.getState().setSession(user, 'token');
    renderAt('/workspaces');
    expect(screen.getByText('private page')).toBeInTheDocument();
  });

  it('sends authenticated users away from login', () => {
    useAuthStore.getState().setSession(user, 'token');
    renderAt('/login');
    expect(screen.getByText('private page')).toBeInTheDocument();
  });
});
