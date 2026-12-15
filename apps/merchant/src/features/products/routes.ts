import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./ProductsPage').then((m) => ({ Component: m.ProductsPage })) },
  { path: ':slug', lazy: () => import('./ProductPage').then((m) => ({ Component: m.ProductPage })) },
];
