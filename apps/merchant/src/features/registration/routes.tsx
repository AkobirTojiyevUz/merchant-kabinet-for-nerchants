import type { RouteObject } from 'react-router';
import type { PublicRouteHandle } from '@/layout/PublicLayout';
import { HeaderActions } from './components/HeaderActions';

const handle = (props: { callback?: boolean; login?: boolean }): PublicRouteHandle => ({
  headerActions: <HeaderActions {...props} />,
});

const keyStep = {
  handle: handle({ callback: true, login: true }),
  lazy: () => import('./pages/KeyStepPage').then((m) => ({ Component: m.KeyStepPage })),
} satisfies RouteObject;

export const routes: RouteObject[] = [
  {
    index: true,
    handle: handle({ login: true }),
    lazy: () => import('./pages/LandingPage').then((m) => ({ Component: m.LandingPage })),
  },
  { path: 'register', ...keyStep },
  // a manager's link: the long token from an SMS, or the short code read out on the phone
  { path: 'register/agent/:token', ...keyStep },
  { path: 'register/code/:linkCode', ...keyStep },
  {
    path: 'register/:sessionId',
    handle: handle({ callback: true }),
    lazy: () => import('./pages/SessionPage').then((m) => ({ Component: m.SessionPage })),
  },
];
