import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { PageLoader } from '@/components/ui/PageLoader';

import { useAuth } from './authContext';

/** Signed-in users only; everyone else is sent to /login and brought back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoader />;
  if (status !== 'authenticated') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}

/** Login / signup pages: already signed-in users go straight to their dashboard. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  if (status === 'loading') return <PageLoader />;
  if (status === 'authenticated') {
    const admin = user?.role === 'admin' || user?.role === 'super_admin';
    return <Navigate to={admin ? '/admin' : '/dashboard'} replace />;
  }
  return children;
}
