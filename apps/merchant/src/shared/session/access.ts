import type { Membership, Permission } from '@/shared/types/domain';

export interface Access {
  isOwner: boolean;
  /** Limited to specific branches (cashier, branch managers). */
  scoped: boolean;
  /** Only the owner signs with the organisation's E-IMZO key. */
  canSign: boolean;
  has: (permission: Permission) => boolean;
}

export const NO_ACCESS: Access = { isOwner: false, scoped: true, canSign: false, has: () => false };

/** UI mirror of the backend permission model; the server re-checks every call. */
export function accessFor(membership: Membership | null): Access {
  if (!membership) return NO_ACCESS;
  const isOwner = membership.owner || membership.systemRole === 'owner';
  return {
    isOwner,
    scoped: membership.scope !== 'all',
    canSign: isOwner,
    has: (permission) => isOwner || membership.permissions.includes(permission),
  };
}
