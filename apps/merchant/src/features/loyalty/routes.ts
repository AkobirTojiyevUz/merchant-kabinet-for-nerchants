import type { RouteObject } from 'react-router';

export const analyticsRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./AnalyticsPage').then((m) => ({ Component: m.AnalyticsPage })) },
];
