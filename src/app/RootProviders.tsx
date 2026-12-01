import { QueryClientProvider } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';

import { AuthProvider } from '@/features/auth/AuthProvider';

import { queryClient } from './queryClient';

/**
 * App-wide providers, mounted as the router's root element so every route
 * (and every test that renders the route tree) gets data fetching and auth.
 */
export function RootProviders() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    </QueryClientProvider>
  );
}
