import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { router } from '@/app/router';
import i18n from '@/i18n';
import { api } from '@/lib/api';
import { authSession } from '@/lib/authSession';
import type { CurrentUser } from '@/types/api';

const session = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresAt: 4_000_000_000,
  tokenType: 'bearer' as const,
};

const makeUser = (role: CurrentUser['role']): CurrentUser => ({
  id: '33333333-3333-4333-8333-333333333333',
  email: 'admin@example.com',
  fullName: 'Platform Owner',
  phone: null,
  role,
  avatarUrl: null,
  city: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
});

const stats = {
  usersByRole: { customer: 10, worker: 4, super_admin: 1 },
  activeUsers: 15,
  newUsersLast30Days: 6,
  workersByVerification: { pending: 2, approved: 2 },
  tevtaCertifiedWorkers: 1,
  bookingsByStatus: { pending: 1, completed: 3 },
  revenue: {
    gross: 50_000,
    commission: 5_000,
    workerPayouts: 45_000,
    emergencyFundContributions: 500,
  },
  emergencyFundBalance: 500,
  pendingFundRequests: 0,
  openComplaints: 1,
};

const analytics = {
  days: 30,
  signups: [{ date: '2026-01-01', customers: 1, workers: 2 }],
  bookings: [{ date: '2026-01-01', total: 2, completed: 1 }],
  revenue: [{ date: '2026-01-01', gross: 1000, commission: 100 }],
  workersByCategory: [{ categoryId: 'c1', name: 'Plumber', workers: 3 }],
  topWorkers: [{ id: 'w1', fullName: 'Ali Raza', city: 'Lahore', avgRating: 4.8, totalJobs: 12 }],
  usersByCity: [{ city: 'Lahore', users: 9 }],
};

function mockApi(role: CurrentUser['role'], responses: Record<string, unknown> = {}) {
  authSession.set(session);
  vi.spyOn(api, 'get').mockImplementation((url: string) => {
    if (Object.hasOwn(responses, url)) return Promise.resolve(responses[url] as never);
    if (url === '/auth/me') return Promise.resolve(makeUser(role) as never);
    if (url === '/admin/stats') return Promise.resolve(stats as never);
    if (url === '/admin/analytics') return Promise.resolve(analytics as never);
    if (url === '/dashboard')
      return Promise.resolve({
        role: 'customer',
        bookingsByStatus: {},
        totalBookings: 0,
        recentBookings: [],
        upcoming: [],
        amountTotal: 0,
        amountThisMonth: 0,
      } as never);
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

function renderAt(path: string) {
  const memoryRouter = createMemoryRouter(router.routes, { initialEntries: [path] });
  render(<RouterProvider router={memoryRouter} />);
  return memoryRouter;
}

describe('admin portal', () => {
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

  it('sends anonymous visitors to the login page', async () => {
    const memoryRouter = renderAt('/admin');
    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/login');
    });
  });

  it('filters categories by visibility and Urdu name and previews the slug when creating one', async () => {
    mockApi('admin', {
      '/admin/categories': [
        {
          id: 'cleaning',
          name: 'Cleaning',
          nameUr: 'صفائی',
          slug: 'cleaning',
          icon: 'sparkles',
          sortOrder: 1,
          isActive: true,
        },
        {
          id: 'painting',
          name: 'Painting',
          nameUr: null,
          slug: 'painting',
          icon: null,
          sortOrder: 2,
          isActive: false,
        },
      ],
    });
    renderAt('/admin/categories');
    const filters = await screen.findByRole('tablist', { name: 'Category visibility' });
    fireEvent.click(within(filters).getByRole('tab', { name: 'Hidden (1)' }));
    expect(await screen.findByText('Painting')).toBeTruthy();
    expect(screen.queryByText('Cleaning')).toBeNull();

    fireEvent.click(within(filters).getByRole('tab', { name: 'All (2)' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search categories' }), {
      target: { value: 'صفائی' },
    });
    expect(await screen.findByText('Cleaning')).toBeTruthy();
    expect(screen.queryByText('Painting')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'New category' }));
    const dialog = await screen.findByRole('dialog', { name: 'New category' });
    fireEvent.change(within(dialog).getByLabelText(/Name \(English\)/i), {
      target: { value: 'Roof Repair' },
    });
    expect(within(dialog).getByText('/roof-repair')).toBeTruthy();
    expect(within(dialog).getByRole('combobox', { name: 'Icon' })).toBeTruthy();
  });

  it.each(['worker', 'customer'] as const)(
    'shows %s details and order history from View',
    async (role) => {
      const isWorker = role === 'worker';
      const user = {
        ...makeUser(role),
        id: `details-${role}`,
        fullName: isWorker ? 'Ali Raza' : 'Sara Khan',
        email: 'details@example.com',
        city: 'Lahore',
      };
      const worker = {
        ...user,
        serviceArea: 'Gulberg',
        skills: ['Pipe fitting'],
        categoryIds: [],
        isAvailable: true,
        hourlyRate: 1200,
        avgRating: 4.8,
        totalJobs: 8,
        experienceYears: 6,
        verificationStatus: 'approved',
        verificationNote: 'Identity checked',
        cnicNumber: null,
        verifiedAt: null,
        tevtaCertified: false,
        hasCnicDocument: true,
        hasTevtaCertificate: false,
      };
      const counterpart = { id: 'other', fullName: isWorker ? 'Sara Khan' : 'Ali Raza' };
      mockApi('admin', {
        [isWorker ? '/admin/workers' : '/admin/users']: {
          items: [isWorker ? worker : user],
          total: 1,
          page: 1,
          pageSize: 12,
        },
        [`/admin/users/${user.id}`]: { ...user, worker: isWorker ? worker : null },
        [`/admin/users/${user.id}/bookings`]: {
          items: [
            {
              id: 'test-booking',
              customer: isWorker ? counterpart : user,
              worker: isWorker ? user : counterpart,
              category: { name: 'Plumbing' },
              status: 'completed',
              scheduledAt: '2026-01-15T00:00:00Z',
              finalAmount: 1200,
            },
          ],
          page: 1,
          pageSize: 6,
          total: 1,
        },
      });
      renderAt(isWorker ? '/admin/workers' : '/admin/users');

      fireEvent.click(await screen.findByRole('button', { name: `View ${user.fullName}` }));
      const dialog = await screen.findByRole('dialog', { name: user.fullName });
      const history = within(dialog).getByRole('region', { name: 'Order history' });
      expect(await within(history).findByText('Plumbing')).toBeTruthy();
      expect(within(history).getByText(new RegExp(counterpart.fullName))).toBeTruthy();
      expect(within(dialog).getByText(user.email)).toBeTruthy();
      if (isWorker) {
        expect(within(dialog).getByText('Gulberg')).toBeTruthy();
        expect(within(dialog).getByRole('button', { name: 'View CNIC' })).toBeTruthy();
      }
    },
  );

  it.each(['customer', 'worker'] as const)('keeps a %s out of /admin', async (role) => {
    mockApi(role);
    const memoryRouter = renderAt('/admin');
    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/dashboard');
    });
    expect(screen.queryByRole('heading', { name: 'Overview' })).toBeNull();
  });

  it('shows the overview with KPIs and charts to a super admin', async () => {
    mockApi('super_admin');
    renderAt('/admin');

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy();
    expect(screen.getByText('Total users')).toBeTruthy();
    expect(screen.getByText('Verified workers')).toBeTruthy();
    expect(await screen.findByText('2 workers awaiting verification')).toBeTruthy();
    expect(await screen.findByRole('img', { name: /sign-ups per day/i })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Workers by verification status' })).toBeTruthy();
    expect(await screen.findByText('Recent sign-ups')).toBeTruthy();
    // Audit log is a super-admin-only nav entry.
    expect(screen.getAllByRole('link', { name: 'Activity log' }).length).toBeGreaterThan(0);
  });

  it('hides the audit log from regular admins', async () => {
    mockApi('admin');
    renderAt('/admin');
    await screen.findByRole('heading', { level: 1, name: 'Overview' });
    expect(screen.queryByRole('link', { name: 'Activity log' })).toBeNull();
  });

  it('redirects an admin who opens the customer dashboard', async () => {
    mockApi('admin');
    const memoryRouter = renderAt('/dashboard');
    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/admin');
    });
  });
});
