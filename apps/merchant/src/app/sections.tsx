import {
  AppstoreOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  EnvironmentOutlined,
  FileProtectOutlined,
  HistoryOutlined,
  HomeOutlined,
  IdcardOutlined,
  KeyOutlined,
  MobileOutlined,
  PrinterOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import type { Hue } from '@uzcard/ui';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router';
import { routes as accountRoutes } from '@/features/account/routes';
import { routes as analyticsRoutes } from '@/features/analytics/routes';
import { routes as branchRoutes } from '@/features/branches/routes';
import { offerRoutes, signLogRoutes } from '@/features/documents/routes';
import { routes as guideRoutes } from '@/features/guide/routes';
import { routes as homeRoutes } from '@/features/home/routes';
import { routes as merchandisingRoutes } from '@/features/merchandising/routes';
import { routes as notificationRoutes } from '@/features/notifications/routes';
import { routes as operationRoutes } from '@/features/operations/routes';
import { routes as productRoutes } from '@/features/products/routes';
import { routes as profileRoutes } from '@/features/profile/routes';
import { ownerRoutes, roleRoutes, staffLogRoutes, staffRoutes } from '@/features/staff/routes';
import { routes as terminalRoutes } from '@/features/terminals/routes';
import type { Access } from '@/shared/session/access';

export type SectionKey =
  | 'home'
  | 'notifications'
  | 'operations'
  | 'analytics'
  | 'terminals'
  | 'products'
  | 'branches'
  | 'staff'
  | 'roles'
  | 'staffLog'
  | 'owner'
  | 'merchandising'
  | 'offers'
  | 'signLog'
  | 'profile'
  | 'account'
  | 'guide';

export type NavGroupKey = 'main' | 'sales' | 'connection' | 'myBranch' | 'documents' | 'settings';

export interface Section {
  key: SectionKey;
  /** Path under /cabinet */
  path: string;
  icon: ReactNode;
  /** Colour of the menu icon and of the mark by the page title. */
  hue: Hue;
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
    hue: 'violet',
    visible: fullOnly,
    group: { full: 'main' },
    routes: homeRoutes,
  },
  {
    key: 'notifications',
    path: 'notifications',
    icon: <BellOutlined />,
    hue: 'amber',
    visible: fullOnly,
    group: { full: 'main' },
    badge: 'notifications',
    routes: notificationRoutes,
  },
  {
    key: 'operations',
    path: 'operations',
    icon: <UnorderedListOutlined />,
    hue: 'green',
    visible: (a) => a.has('ops'),
    group: { full: 'sales', scoped: 'myBranch' },
    scopedLabel: 'operationsScoped',
    routes: operationRoutes,
  },
  {
    key: 'analytics',
    path: 'analytics',
    icon: <BarChartOutlined />,
    hue: 'blue',
    visible: (a) => !a.scoped && a.has('ops'),
    group: { full: 'sales' },
    routes: analyticsRoutes,
  },
  {
    key: 'merchandising',
    path: 'merchandising',
    icon: <PrinterOutlined />,
    hue: 'amber',
    visible: (a) => a.has('profile'),
    group: { full: 'sales' },
    routes: merchandisingRoutes,
  },
  {
    key: 'products',
    path: 'products',
    icon: <AppstoreOutlined />,
    hue: 'violet',
    visible: (a) => a.isOwner,
    group: { full: 'connection' },
    routes: productRoutes,
  },
  {
    key: 'terminals',
    path: 'terminals',
    icon: <MobileOutlined />,
    hue: 'teal',
    visible: (a) => a.has('termView'),
    group: { full: 'connection', scoped: 'myBranch' },
    scopedLabel: 'terminalsScoped',
    badge: 'terminalsAttention',
    routes: terminalRoutes,
  },
  {
    key: 'offers',
    path: 'offers',
    icon: <FileProtectOutlined />,
    hue: 'green',
    visible: (a) => !a.scoped && (a.isOwner || a.has('export')),
    group: { full: 'documents' },
    routes: offerRoutes,
  },
  {
    key: 'signLog',
    path: 'sign-log',
    icon: <KeyOutlined />,
    hue: 'blue',
    visible: (a) => !a.scoped && (a.isOwner || a.has('export')),
    group: { full: 'documents' },
    routes: signLogRoutes,
  },
  {
    key: 'staffLog',
    path: 'staff-log',
    icon: <HistoryOutlined />,
    hue: 'teal',
    visible: (a) => a.isOwner,
    group: { full: 'documents' },
    routes: staffLogRoutes,
  },
  {
    key: 'profile',
    path: 'organization',
    icon: <IdcardOutlined />,
    hue: 'orange',
    visible: (a) => a.has('profile'),
    group: { full: 'settings' },
    routes: profileRoutes,
  },
  {
    key: 'branches',
    path: 'branches',
    icon: <EnvironmentOutlined />,
    hue: 'rose',
    visible: (a) => a.has('branches'),
    group: { full: 'settings', scoped: 'myBranch' },
    routes: branchRoutes,
  },
  {
    key: 'guide',
    path: 'guide',
    icon: <BookOutlined />,
    hue: 'teal',
    visible: (a) => a.scoped,
    group: { full: 'myBranch', scoped: 'myBranch' },
    routes: guideRoutes,
  },
  {
    key: 'staff',
    path: 'staff',
    icon: <TeamOutlined />,
    hue: 'blue',
    visible: (a) => a.isOwner,
    group: { full: 'settings' },
    routes: staffRoutes,
  },
  {
    key: 'roles',
    path: 'roles',
    icon: <UserSwitchOutlined />,
    hue: 'violet',
    visible: (a) => a.isOwner,
    group: { full: 'settings' },
    routes: roleRoutes,
  },
  {
    key: 'owner',
    path: 'owner',
    icon: <SwapOutlined />,
    hue: 'orange',
    visible: (a) => a.isOwner,
    group: { full: 'settings' },
    routes: ownerRoutes,
  },
  {
    key: 'account',
    path: 'account',
    icon: <SafetyCertificateOutlined />,
    hue: 'violet',
    visible: () => true,
    group: { full: 'settings' },
    routes: accountRoutes,
  },
];

/** Daily work first; what is set up once sits in «Настройки» at the bottom. */
export const NAV_GROUP_ORDER: NavGroupKey[] = [
  'main',
  'myBranch',
  'sales',
  'connection',
  'documents',
  'settings',
];

/** Old paths of renamed pages and of former tabs: links and notifications lead to the new pages. The first is the default. */
export const MOVED_TABS: Record<string, Record<string, SectionKey>> = {
  profile: { profile: 'profile' },
  'loyalty/analytics': { analytics: 'analytics' },
  documents: { offers: 'offers', log: 'signLog' },
};

const sectionOf = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!;

/** Path of a section, with the filter its list opens on. */
export const cabinetPath = (section: SectionKey, filter?: Record<string, string>) =>
  `/cabinet/${sectionOf(section).path}${filter ? `?${new URLSearchParams(filter)}` : ''}`;

/** Whether the user may open the section: a link to a closed one is not offered. */
export const canOpen = (section: SectionKey, access: Access) => sectionOf(section).visible(access);
