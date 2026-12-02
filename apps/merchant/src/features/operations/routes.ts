import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./OperationsPage').then((m) => ({ Component: m.OperationsPage })) },
];
