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
  'registrations.view',
  'support.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Default role model the backend starts with. Administrators edit it in «Роли»;
 * the server is the authority and returns the signed-in employee's permissions.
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
    'registrations.view',
    'support.manage',
  ],
  moderator: ['merchants.view', 'moderation.manage'],
  support: ['merchants.view', 'terminals.retry', 'monitoring.view', 'registrations.view', 'support.manage'],
  marketing: ['funnel.view', 'dictionaries.view', 'dictionaries.manage'],
};

/** Administrator rights are fixed: the role always has every permission. */
export const LOCKED_ROLE: StaffRole = 'admin';

export type RolePermissions = Record<StaffRole, Permission[]>;

export const permissionsOf = (matrix: RolePermissions, role: StaffRole): readonly Permission[] =>
  role === LOCKED_ROLE ? PERMISSIONS : (matrix[role] ?? []);
