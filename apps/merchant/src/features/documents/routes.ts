import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./DocumentsPage').then((m) => ({ Component: m.DocumentsPage })) },
];
