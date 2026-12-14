import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { router } from '@/app/router';
import i18n from '@/i18n';
import { api, ApiClientError } from '@/lib/api';
import { authSession } from '@/lib/authSession';
import type { CurrentUser, CustomerDashboard, LoginResult } from '@/types/api';

const user: CurrentUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'ayesha@example.com',
  fullName: 'Ayesha Khan',
  phone: null,
  role: 'customer',
  avatarUrl: null,
  city: 'Lahore',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
};

const session = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresAt: 4_000_000_000,
  tokenType: 'bearer' as const,
};

const dashboard: CustomerDashboard = {
  role: 'customer',
  bookingsByStatus: { pending: 1, completed: 2 },
  totalBookings: 3,
  recentBookings: [],
  upcoming: [],
  amountTotal: 0,
  amountThisMonth: 0,
};

function renderAt(path: string) {
  const memoryRouter = createMemoryRouter(router.routes, { initialEntries: [path] });
  render(<RouterProvider router={memoryRouter} />);
  return memoryRouter;
}

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('authentication pages', () => {
  beforeAll(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    authSession.clear();
  });

  it('shows validation errors before calling the API', async () => {
    const post = vi.spyOn(api, 'post');
    renderAt('/login');
    await screen.findByRole('heading', { level: 1, name: /welcome back/i });

    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeTruthy();
    expect(screen.getByText('Enter your password')).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows a friendly message for wrong credentials', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(
      new ApiClientError('Invalid email or password', 401, 'INVALID_CREDENTIALS'),
    );
    renderAt('/login');
    await screen.findByRole('heading', { level: 1, name: /welcome back/i });

    type(/email address/i, 'ayesha@example.com');
    type(/^password/i, 'WrongPass1');
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    expect(await screen.findByText('Incorrect email or password.')).toBeTruthy();
  });

  it('logs in, stores the session and opens the dashboard', async () => {
    const result: LoginResult = { session, user };
    const post = vi.spyOn(api, 'post').mockResolvedValue(result);
    vi.spyOn(api, 'get').mockResolvedValue(dashboard);

    const memoryRouter = renderAt('/login');
    await screen.findByRole('heading', { level: 1, name: /welcome back/i });
    type(/email address/i, 'Ayesha@Example.com');
    type(/^password/i, 'Str0ng-Pass');
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/dashboard');
    });
    expect(post).toHaveBeenCalledWith('/auth/login', {
      email: 'ayesha@example.com',
      password: 'Str0ng-Pass',
    });
    expect(authSession.get()?.accessToken).toBe('access');
    expect(await screen.findByRole('heading', { level: 1, name: /welcome, ayesha/i })).toBeTruthy();
  });

  it('only redirects to in-app paths after login (no open redirect)', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ session, user } satisfies LoginResult);
    vi.spyOn(api, 'get').mockResolvedValue(dashboard);

    const memoryRouter = renderAt('/login?next=//evil.example.com');
    await screen.findByRole('heading', { level: 1, name: /welcome back/i });
    type(/email address/i, 'ayesha@example.com');
    type(/^password/i, 'Str0ng-Pass');
    fireEvent.click(screen.getByRole('button', { name: /^log in$/i }));

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/dashboard');
    });
  });

  it('sends signed-out visitors from /dashboard to /login', async () => {
    const memoryRouter = renderAt('/dashboard');
    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/login');
    });
    expect(memoryRouter.state.location.search).toContain('next=%2Fdashboard');
  });

  it('signup pre-selects the worker role and checks matching passwords', async () => {
    const post = vi.spyOn(api, 'post');
    renderAt('/signup?role=worker');
    await screen.findByRole('heading', { level: 1, name: /create your account/i });

    expect(screen.getByRole<HTMLInputElement>('radio', { name: /find work/i }).checked).toBe(true);

    type(/full name/i, 'Muhammad Bilal');
    type(/email address/i, 'bilal@example.com');
    fireEvent.change(screen.getByLabelText(/^city/i), { target: { value: 'Lahore' } });
    type(/^password/i, 'Str0ng-Pass');
    type(/confirm password/i, 'Different1');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Passwords do not match')).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
  });

  it('rates password strength live as the user types', async () => {
    renderAt('/signup');
    await screen.findByRole('heading', { level: 1, name: /create your account/i });

    type(/^password/i, 'abc');
    expect(screen.getByText('Weak')).toBeTruthy();

    type(/^password/i, 'Abcdefg1!');
    expect(screen.getByText('Good')).toBeTruthy();

    type(/^password/i, 'Abcdefghijk1!');
    expect(screen.getByText('Strong')).toBeTruthy();
  });

  it('signup shows the "check your email" step when confirmation is required', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      userId: user.id,
      email: 'bilal@example.com',
      role: 'worker',
      requiresEmailConfirmation: true,
      session: null,
    });
    renderAt('/signup?role=worker');
    await screen.findByRole('heading', { level: 1, name: /create your account/i });

    type(/full name/i, 'Muhammad Bilal');
    type(/email address/i, 'bilal@example.com');
    type(/mobile number/i, '0300 1234567');
    fireEvent.change(screen.getByLabelText(/^city/i), { target: { value: 'Lahore' } });
    type(/^password/i, 'Str0ng-Pass');
    type(/confirm password/i, 'Str0ng-Pass');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /check your email/i }),
    ).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/auth/register', {
      role: 'worker',
      fullName: 'Muhammad Bilal',
      email: 'bilal@example.com',
      city: 'Lahore',
      password: 'Str0ng-Pass',
      phone: '+923001234567',
    });
  });
});
