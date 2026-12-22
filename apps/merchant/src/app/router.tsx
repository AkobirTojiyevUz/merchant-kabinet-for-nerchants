import { ErrorScreen } from '@uzcard/ui';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { routes as authRoutes } from '@/features/auth/routes';
import { routes as registrationRoutes } from '@/features/registration/routes';
import { CabinetLayout } from '@/layout/CabinetLayout';
import { CabinetHome, RequireSection, RequireSession } from '@/layout/guards';
import { MovedTab } from '@/layout/MovedTab';
import { PublicLayout } from '@/layout/PublicLayout';
import { MOVED_TABS, SECTIONS } from './sections';

const cabinet: RouteObject = {
  path: '/cabinet',
  element: <RequireSession />,
  errorElement: <ErrorScreen />,
  children: [
    {
      element: <CabinetLayout />,
      children: [
        { index: true, element: <CabinetHome /> },
        ...SECTIONS.map<RouteObject>((section) => ({
          path: section.path,
          element: <RequireSection section={section} />,
          children: section.routes,
        })),
        ...Object.entries(MOVED_TABS).map<RouteObject>(([path, tabs]) => ({
          path,
          element: <MovedTab tabs={tabs} />,
        })),
        { path: '*', element: <ErrorScreen kind="notFound" /> },
      ],
    },
  ],
};

export const router = createBrowserRouter(
  [
    {
      element: <PublicLayout />,
      errorElement: <ErrorScreen />,
      children: [...registrationRoutes, ...authRoutes],
    },
    cabinet,
    { path: '*', element: <Navigate to="/" replace /> },
  ],
  { basename: import.meta.env.BASE_URL },
);
