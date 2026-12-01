import { createBrowserRouter } from 'react-router-dom';

import { PublicLayout } from '@/components/layout/PublicLayout';

import { RootProviders } from './RootProviders';

// Route-level code splitting: each page is fetched only when first visited.
export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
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
