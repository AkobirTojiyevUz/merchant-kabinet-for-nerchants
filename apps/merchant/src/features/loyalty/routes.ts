import type { RouteObject } from 'react-router';

export const promoRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./PromosPage').then((m) => ({ Component: m.PromosPage })) },
];

export const analyticsRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./AnalyticsPage').then((m) => ({ Component: m.AnalyticsPage })) },
];
