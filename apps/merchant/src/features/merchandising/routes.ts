import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  {
    index: true,
    lazy: () => import('./MerchandisingPage').then((m) => ({ Component: m.MerchandisingPage })),
  },
];
