import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installStaleBuildReload } from '@uzcard/ui';
import { App } from '@/app/App';
import '@/i18n';

// a tab older than the last deploy loads the new build instead of failing on a missing chunk
installStaleBuildReload();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
