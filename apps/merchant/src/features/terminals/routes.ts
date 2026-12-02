import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./TerminalsPage').then((m) => ({ Component: m.TerminalsPage })) },
];
