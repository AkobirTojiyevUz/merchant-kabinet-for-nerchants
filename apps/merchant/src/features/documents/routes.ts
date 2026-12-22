import type { RouteObject } from 'react-router';

export const offerRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./pages').then((m) => ({ Component: m.OffersPage })) },
];

export const signLogRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./pages').then((m) => ({ Component: m.SignLogPage })) },
];
