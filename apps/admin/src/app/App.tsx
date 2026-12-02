import { AppProviders, brands, createQueryClient } from '@uzcard/ui';
import { RouterProvider } from 'react-router';
import { AuthProvider } from '@/shared/auth/AuthProvider';
import { router } from './router';

const queryClient = createQueryClient();

export function App() {
  return (
    <AppProviders brand={brands.admin} queryClient={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppProviders>
  );
}
