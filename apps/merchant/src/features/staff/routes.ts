import type { RouteObject } from 'react-router';

export const staffRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./StaffPage').then((m) => ({ Component: m.StaffPage })) },
];

export const roleRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./pages').then((m) => ({ Component: m.RolesPage })) },
];

export const staffLogRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./pages').then((m) => ({ Component: m.StaffLogPage })) },
];

export const ownerRoutes: RouteObject[] = [
  { index: true, lazy: () => import('./pages').then((m) => ({ Component: m.OwnerPage })) },
];
