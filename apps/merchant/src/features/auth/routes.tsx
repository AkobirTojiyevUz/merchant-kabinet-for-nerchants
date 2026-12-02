import type { RouteObject } from 'react-router';
import type { PublicRouteHandle } from '@/layout/PublicLayout';
import { ConnectButton } from './components/ConnectButton';

const handle: PublicRouteHandle = { headerActions: <ConnectButton /> };

export const routes: RouteObject[] = [
  {
    path: '/login',
    handle,
    children: [
      { index: true, lazy: () => import('./LoginPage').then((m) => ({ Component: m.LoginPage })) },
      { path: 'reset', lazy: () => import('./ResetPage').then((m) => ({ Component: m.ResetPage })) },
    ],
  },
  {
    path: '/invite',
    handle,
    children: [
      { index: true, lazy: () => import('./InvitePage').then((m) => ({ Component: m.InviteHelpPage })) },
      { path: ':token', lazy: () => import('./InvitePage').then((m) => ({ Component: m.InvitePage })) },
    ],
  },
];
