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
              import('@/pages/admin/AdminOverviewPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'users',
            lazy: () =>
              import('@/pages/admin/AdminUsersPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'workers',
            lazy: () =>
              import('@/pages/admin/AdminWorkersPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'categories',
            lazy: () =>
              import('@/pages/admin/AdminCategoriesPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'settings',
            lazy: () =>
              import('@/pages/admin/AdminSettingsPage').then((m) => ({ Component: m.default })),
          },
          {
            path: 'audit',
            lazy: () =>
              import('@/pages/admin/AdminAuditPage').then((m) => ({ Component: m.default })),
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
            path: 'dashboard',
            lazy: () => import('@/pages/DashboardPage').then((m) => ({ Component: m.default })),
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
