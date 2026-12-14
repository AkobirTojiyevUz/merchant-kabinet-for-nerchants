import {
  AppstoreOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  GiftOutlined,
  HomeOutlined,
  IdcardOutlined,
  MobileOutlined,
  PrinterOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router';
import { routes as accountRoutes } from '@/features/account/routes';
import { routes as branchRoutes } from '@/features/branches/routes';
import { routes as documentRoutes } from '@/features/documents/routes';
import { routes as guideRoutes } from '@/features/guide/routes';
import { routes as homeRoutes } from '@/features/home/routes';
import { analyticsRoutes, promoRoutes } from '@/features/loyalty/routes';
import { routes as merchandisingRoutes } from '@/features/merchandising/routes';
import { routes as notificationRoutes } from '@/features/notifications/routes';
import { routes as operationRoutes } from '@/features/operations/routes';
import { routes as productRoutes } from '@/features/products/routes';
import { routes as profileRoutes } from '@/features/profile/routes';
import { routes as staffRoutes } from '@/features/staff/routes';
import { routes as terminalRoutes } from '@/features/terminals/routes';
import type { Access } from '@/shared/session/access';

export type SectionKey =
  | 'home'
  | 'notifications'
  | 'operations'
  | 'promos'
  | 'analytics'
  | 'terminals'
  | 'products'
  | 'branches'
  | 'staff'
  | 'merchandising'
  | 'documents'
  | 'profile'
  | 'account'
  | 'guide';

export type NavGroupKey =
  'main' | 'sales' | 'loyalty' | 'connection' | 'company' | 'documents' | 'myBranch' | 'account';

export interface Section {
  key: SectionKey;
  /** Path under /cabinet */
  path: string;
  icon: ReactNode;
  /** Who sees the section; the backend enforces the same rule. */
  visible: (access: Access) => boolean;
  /** Menu group for full-access and for branch-scoped users. */
  group: { full: NavGroupKey; scoped?: NavGroupKey };
  /** Label key when the user is branch-scoped, e.g. «Операции филиала». */
  scopedLabel?: 'operationsScoped' | 'terminalsScoped';
  badge?: 'notifications' | 'terminalsAttention';
  routes: RouteObject[];
}

const fullOnly = (a: Access) => !a.scoped;

/** Drives the menu, the route table and access checks — one place per section. */
export const SECTIONS: Section[] = [
  {
    key: 'home',
    path: 'home',
    icon: <HomeOutlined />,
    visible: fullOnly,
    group: { full: 'main' },
    routes: homeRoutes,
  },
  {
    key: 'notifications',
    path: 'notifications',
    icon: <BellOutlined />,
    visible: fullOnly,
    group: { full: 'main' },
    badge: 'notifications',
    routes: notificationRoutes,
  },
  {
    key: 'operations',
    path: 'operations',
    icon: <UnorderedListOutlined />,
    visible: (a) => a.has('ops'),
    group: { full: 'sales', scoped: 'myBranch' },
    scopedLabel: 'operationsScoped',
    routes: operationRoutes,
  },
  {
    key: 'promos',
    path: 'loyalty/promos',
    icon: <GiftOutlined />,
    visible: fullOnly,
    group: { full: 'loyalty' },
    routes: promoRoutes,
  },
  {
    key: 'analytics',
    path: 'loyalty/analytics',
    icon: <BarChartOutlined />,
    visible: (a) => !a.scoped && a.has('ops'),
    group: { full: 'loyalty' },
    routes: analyticsRoutes,
  },
  {
    key: 'terminals',
    path: 'terminals',
    icon: <MobileOutlined />,
    visible: (a) => a.has('termView'),
    group: { full: 'connection', scoped: 'myBranch' },
    scopedLabel: 'terminalsScoped',
    badge: 'terminalsAttention',
    routes: terminalRoutes,
  },
  {
    key: 'products',
    path: 'products',
    icon: <AppstoreOutlined />,
    visible: (a) => a.isOwner,
    group: { full: 'connection' },
    routes: productRoutes,
  },
  {
    key: 'branches',
    path: 'branches',
    icon: <EnvironmentOutlined />,
    visible: (a) => a.has('branches'),
    group: { full: 'company' },
    routes: branchRoutes,
  },
  {
    key: 'staff',
    path: 'staff',
    icon: <TeamOutlined />,
    visible: (a) => a.isOwner,
    group: { full: 'company' },
    routes: staffRoutes,
  },
  {
    key: 'merchandising',
    path: 'merchandising',
    icon: <PrinterOutlined />,
    visible: (a) => a.has('profile'),
    group: { full: 'company' },
    routes: merchandisingRoutes,
  },
  {
    key: 'documents',
    path: 'documents',
    icon: <FileTextOutlined />,
    visible: (a) => !a.scoped && (a.isOwner || a.has('export')),
    group: { full: 'documents' },
    routes: documentRoutes,
  },
  {
    key: 'profile',
    path: 'profile',
    icon: <IdcardOutlined />,
    visible: (a) => a.has('profile'),
    group: { full: 'documents' },
    routes: profileRoutes,
  },
  {
    key: 'guide',
    path: 'guide',
    icon: <BookOutlined />,
    visible: (a) => a.scoped,
    group: { full: 'myBranch', scoped: 'myBranch' },
    routes: guideRoutes,
  },
  {
    key: 'account',
    path: 'account',
    icon: <SafetyCertificateOutlined />,
    visible: () => true,
    group: { full: 'documents', scoped: 'account' },
    routes: accountRoutes,
  },
];

export const NAV_GROUP_ORDER: NavGroupKey[] = [
  'main',
  'sales',
  'loyalty',
  'connection',
  'company',
  'myBranch',
  'documents',
  'account',
];

export const cabinetPath = (section: SectionKey) =>
  `/cabinet/${SECTIONS.find((s) => s.key === section)!.path}`;
