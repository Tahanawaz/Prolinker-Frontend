import { createBrowserRouter } from 'react-router-dom';

import { PublicLayout } from '@/components/layout/PublicLayout';

import { RootProviders } from './RootProviders';

// Route-level code splitting: each page is fetched only when first visited.
export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
      {
        path: 'admin',
        lazy: () => import('@/features/admin/AdminLayout').then((m) => ({ Component: m.default })),
        children: [
          {
            index: true,
            lazy: () =>
              import('@/features/admin/pages/AdminOverviewPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'verification',
            lazy: () =>
              import('@/features/admin/pages/AdminVerificationPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'bookings',
            lazy: () =>
              import('@/features/admin/pages/AdminBookingsPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'users',
            lazy: () =>
              import('@/features/admin/pages/AdminUsersPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'workers',
            lazy: () =>
              import('@/features/admin/pages/AdminWorkersPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'categories',
            lazy: () =>
              import('@/features/admin/pages/AdminCategoriesPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'disputes',
            lazy: () =>
              import('@/features/admin/pages/AdminDisputesPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'payments',
            lazy: () =>
              import('@/features/admin/pages/AdminPaymentsPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'bonuses',
            lazy: () =>
              import('@/features/admin/pages/AdminBonusesPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'emergency-fund',
            lazy: () =>
              import('@/features/admin/pages/AdminFundPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'security',
            lazy: () =>
              import('@/features/admin/pages/AdminSecurityPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'account',
            lazy: () =>
              import('@/features/portal/pages/AccountPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'settings',
            lazy: () =>
              import('@/features/admin/pages/AdminSettingsPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'audit',
            lazy: () =>
              import('@/features/admin/pages/AdminAuditPage').then((m) => ({
                Component: m.default,
              })),
          },
        ],
      },
      {
        path: 'dashboard',
        lazy: () =>
          import('@/features/portal/PortalLayout').then((m) => ({ Component: m.default })),
        children: [
          {
            index: true,
            lazy: () =>
              import('@/features/portal/pages/PortalOverviewPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'find',
            lazy: () =>
              import('@/features/portal/pages/FindWorkersPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'find/:id',
            lazy: () =>
              import('@/features/portal/pages/WorkerDetailPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'earnings',
            lazy: () =>
              import('@/features/portal/pages/EarningsPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'profile',
            lazy: () =>
              import('@/features/portal/pages/WorkerProfilePage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'bookings',
            lazy: () =>
              import('@/features/portal/pages/BookingsPage').then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: 'account',
            lazy: () =>
              import('@/features/portal/pages/AccountPage').then((m) => ({ Component: m.default })),
          },
        ],
      },
      {
        element: <PublicLayout />,
        children: [
          {
            index: true,
            lazy: () => import('@/pages/HomePage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'services',
            lazy: () => import('@/pages/ServicesPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'for-workers',
            lazy: () => import('@/pages/ForWorkersPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'tevta',
            lazy: () => import('@/pages/TevtaPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'about',
            lazy: () => import('@/pages/AboutPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'faq',
            lazy: () => import('@/pages/FaqPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'contact',
            lazy: () => import('@/pages/ContactPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'privacy',
            lazy: () => import('@/pages/LegalPage').then((m) => ({ Component: m.PrivacyPage })),
          },
          {
            path: 'terms',
            lazy: () => import('@/pages/LegalPage').then((m) => ({ Component: m.TermsPage })),
          },
          {
            path: 'login',
            lazy: () => import('@/pages/LoginPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'signup',
            lazy: () => import('@/pages/SignupPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'forgot-password',
            lazy: () =>
              import('@/pages/ForgotPasswordPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'reset-password',
            lazy: () => import('@/pages/ResetPasswordPage').then((m) => ({ Component: m.default })),
          },
          {
            path: '*',
            lazy: () => import('@/pages/NotFoundPage').then((m) => ({ Component: m.default })),
          },
        ],
      },
    ],
  },
]);
