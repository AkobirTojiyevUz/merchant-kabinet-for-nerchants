import {
  AlertOutlined,
  AuditOutlined,
  BookOutlined,
  FunnelPlotOutlined,
  PictureOutlined,
  ShopOutlined,
  TeamOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import type { ComponentType, ReactNode } from 'react';
import type { Permission } from '@/shared/auth/permissions';

export type CounterKey = 'monitoring' | 'approvals' | 'moderation';

export interface Section {
  key:
    | 'funnel'
    | 'merchants'
    | 'monitoring'
    | 'dictionaries'
    | 'partners'
    | 'staff'
    | 'approvals'
    | 'moderation';
  path: string;
  icon: ReactNode;
  permission: Permission;
  counter?: CounterKey;
  page: () => Promise<{ Component: ComponentType }>;
}

/** Drives both the side menu and the route table, so the two never drift apart. */
export const SECTIONS: Section[] = [
  {
    key: 'funnel',
    path: '/funnel',
    icon: <FunnelPlotOutlined />,
    permission: 'funnel.view',
    page: () => import('@/features/funnel/FunnelPage').then((m) => ({ Component: m.FunnelPage })),
  },
  {
    key: 'merchants',
    path: '/merchants',
    icon: <ShopOutlined />,
    permission: 'merchants.view',
    page: () => import('@/features/merchants/MerchantsPage').then((m) => ({ Component: m.MerchantsPage })),
  },
  {
    key: 'monitoring',
    path: '/monitoring',
    icon: <AlertOutlined />,
    permission: 'monitoring.view',
    counter: 'monitoring',
    page: () => import('@/features/monitoring/MonitoringPage').then((m) => ({ Component: m.MonitoringPage })),
  },
  {
    key: 'dictionaries',
    path: '/dictionaries',
    icon: <BookOutlined />,
    permission: 'dictionaries.view',
    page: () =>
      import('@/features/dictionaries/DictionariesPage').then((m) => ({ Component: m.DictionariesPage })),
  },
  {
    key: 'partners',
    path: '/partners',
    icon: <TeamOutlined />,
    permission: 'partners.manage',
    page: () => import('@/features/partners/PartnersPage').then((m) => ({ Component: m.PartnersPage })),
  },
  {
    key: 'staff',
    path: '/staff',
    icon: <UserSwitchOutlined />,
    permission: 'staff.manage',
    page: () => import('@/features/staff/StaffPage').then((m) => ({ Component: m.StaffPage })),
  },
  {
    key: 'approvals',
    path: '/approvals',
    icon: <AuditOutlined />,
    permission: 'approvals.decide',
    counter: 'approvals',
    page: () => import('@/features/approvals/ApprovalsPage').then((m) => ({ Component: m.ApprovalsPage })),
  },
  {
    key: 'moderation',
    path: '/moderation',
    icon: <PictureOutlined />,
    permission: 'moderation.manage',
    counter: 'moderation',
    page: () => import('@/features/moderation/ModerationPage').then((m) => ({ Component: m.ModerationPage })),
  },
];
