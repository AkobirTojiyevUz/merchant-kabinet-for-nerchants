import { setupWorker } from 'msw/browser';
import { env } from '@/config/env';
import { registerEdsClient } from '@/shared/eds/client';
import { mockEdsClient } from './eds';
import { handlers } from './handlers';

export async function startMockApi() {
  if (!env.realEdsWithMocks) registerEdsClient(mockEdsClient);
  await setupWorker(...handlers).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
