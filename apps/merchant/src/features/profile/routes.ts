import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./ProfilePage').then((m) => ({ Component: m.ProfilePage })) },
];
