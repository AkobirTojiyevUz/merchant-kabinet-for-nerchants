import { AppProviders, brands, createQueryClient } from '@uzcard/ui';
import { RouterProvider } from 'react-router';
import { SignatureProvider } from '@/shared/eds/SignatureProvider';
import { SessionProvider } from '@/shared/session/SessionProvider';
import { router } from './router';

const queryClient = createQueryClient();

export function App() {
  return (
    <AppProviders brand={brands.merchant} queryClient={queryClient}>
      <SessionProvider>
        <SignatureProvider>
          <RouterProvider router={router} />
        </SignatureProvider>
      </SessionProvider>
    </AppProviders>
  );
}
