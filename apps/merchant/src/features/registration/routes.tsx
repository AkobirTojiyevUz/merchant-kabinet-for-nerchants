import type { RouteObject } from 'react-router';
import type { PublicRouteHandle } from '@/layout/PublicLayout';
import { HeaderActions } from './components/HeaderActions';

const handle = (props: { callback?: boolean; login?: boolean }): PublicRouteHandle => ({
  headerActions: <HeaderActions {...props} />,
});

export const routes: RouteObject[] = [
  {
    index: true,
    handle: handle({ login: true }),
    lazy: () => import('./pages/LandingPage').then((m) => ({ Component: m.LandingPage })),
  },
  {
    path: 'register',
    handle: handle({ callback: true, login: true }),
    lazy: () => import('./pages/KeyStepPage').then((m) => ({ Component: m.KeyStepPage })),
  },
  {
    path: 'register/:sessionId',
    handle: handle({ callback: true }),
    lazy: () => import('./pages/SessionPage').then((m) => ({ Component: m.SessionPage })),
  },
];
