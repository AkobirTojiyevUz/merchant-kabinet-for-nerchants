import type { StaffRole } from '@/shared/types/domain';

export const PERMISSIONS = [
  'funnel.view',
  'merchants.view',
  'merchants.manage',
  'terminals.retry',
  'monitoring.view',
  'whitelist.manage',
  'dictionaries.view',
  'dictionaries.manage',
  'offers.publish',
  'partners.manage',
  'approvals.decide',
  'staff.manage',
  'audit.view',
  'moderation.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Mirror of the backend role model. The server is the authority — the UI only
 * uses this to hide what a role cannot do.
 */
export const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  operations: [
    'funnel.view',
    'merchants.view',
    'merchants.manage',
    'terminals.retry',
    'monitoring.view',
    'whitelist.manage',
    'dictionaries.view',
    'partners.manage',
    'approvals.decide',
  ],
  moderator: ['merchants.view', 'moderation.manage'],
  support: ['merchants.view', 'terminals.retry', 'monitoring.view'],
};

export const hasPermission = (role: StaffRole | undefined, permission: Permission) =>
  !!role && ROLE_PERMISSIONS[role].includes(permission);
