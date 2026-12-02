import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./GuidePage').then((m) => ({ Component: m.GuidePage })) },
];
