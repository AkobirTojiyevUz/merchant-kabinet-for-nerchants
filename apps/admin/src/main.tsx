import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { env } from '@/config/env';
import '@/i18n';

async function bootstrap() {
  if (env.useMocks) {
    const { startMockApi } = await import('@/mocks/browser');
    await startMockApi();
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
