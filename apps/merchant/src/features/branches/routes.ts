import type { RouteObject } from 'react-router';

const form = () => import('./BranchFormPage').then((m) => ({ Component: m.BranchFormPage }));

export const routes: RouteObject[] = [
  { index: true, lazy: () => import('./BranchesPage').then((m) => ({ Component: m.BranchesPage })) },
  { path: 'new', lazy: form },
  { path: ':id', lazy: form },
];
