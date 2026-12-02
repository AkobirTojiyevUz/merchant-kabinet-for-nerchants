import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export async function startMockApi() {
  await setupWorker(...handlers).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
