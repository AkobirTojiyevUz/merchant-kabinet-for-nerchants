import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { AppLayout } from '@/layout/AppLayout';
import { RequireAuth, RequirePermission } from '@/layout/guards';
import { HomeRedirect } from '@/layout/HomeRedirect';
import { SECTIONS } from './sections';
import { ErrorScreen } from '@uzcard/ui';

const merchantRoutes: RouteObject[] = [
  {
    path: '/merchants/:id',
    lazy: () => import('@/features/merchants/MerchantPage').then((m) => ({ Component: m.MerchantPage })),
  },
  {
    path: '/merchants/:id/channel',
    lazy: () => import('@/features/merchants/ReassignPage').then((m) => ({ Component: m.ReassignPage })),
  },
];

export const router = createBrowserRouter(
  [
    {
      path: '/login',
      lazy: () => import('@/features/auth/LoginPage').then((m) => ({ Component: m.LoginPage })),
    },
    {
      element: <RequireAuth />,
      errorElement: <ErrorScreen />,
      children: [
        {
          element: <AppLayout />,
          children: [
            { index: true, element: <HomeRedirect /> },
            ...SECTIONS.map<RouteObject>(({ path, permission, page }) => ({
              element: <RequirePermission permission={permission} />,
              children: [{ path, lazy: page }, ...(path === '/merchants' ? merchantRoutes : [])],
            })),
            { path: '*', element: <ErrorScreen kind="notFound" /> },
          ],
        },
      ],
    },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
  { basename: import.meta.env.BASE_URL },
);
