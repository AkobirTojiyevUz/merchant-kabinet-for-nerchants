import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./HomePage').then((m) => ({ Component: m.HomePage })) },
];
