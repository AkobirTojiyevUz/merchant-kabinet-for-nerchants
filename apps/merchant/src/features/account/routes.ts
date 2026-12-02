import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./AccountPage').then((m) => ({ Component: m.AccountPage })) },
];
