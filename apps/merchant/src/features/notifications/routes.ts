import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  {
    index: true,
    lazy: () => import('./NotificationsPage').then((m) => ({ Component: m.NotificationsPage })),
  },
];
