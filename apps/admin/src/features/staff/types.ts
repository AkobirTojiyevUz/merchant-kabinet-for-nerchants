import type { ISODate, PageQuery, StaffRef, StaffRole } from '@/shared/types/domain';

export interface StaffMember {
  id: string;
  name: string;
  login: string;
  role: StaffRole;
  lastLoginAt: ISODate | null;
  status: 'active' | 'session_closed' | 'blocked' | 'invited';
}

export interface NewStaffMember {
  name: string;
  login: string;
  role: StaffRole;
}

export type StaffCommand = 'reset_password' | 'end_session' | 'block' | 'unblock';

export const AUDIT_ACTIONS = [
  'approval_requested',
  'approval_confirmed',
  'approval_rejected',
  'whitelist_paused',
  'whitelist_resumed',
  'terminal_retry',
  'offer_uploaded',
  'card_approved',
  'card_rejected',
  'mcc_added',
  'mcc_removed',
  'category_added',
  'category_updated',
  'category_removed',
  'template_updated',
  'mcc_disabled',
  'mcc_enabled',
  'inn_added',
  'inn_removed',
  'category_hidden',
  'category_shown',
  'notification_disabled',
  'notification_enabled',
  'agent_password_reset',
  'agent_group_changed',
  'staff_invited',
  'staff_role_changed',
  'staff_password_reset',
  'staff_session_ended',
  'staff_blocked',
  'staff_unblocked',
  'role_permissions_changed',
  'agent_created',
  'agent_blocked',
  'agent_unblocked',
  'leads_transferred',
  'bank_created',
  'terminal_resumed',
  'branch_hidden',
  'branch_shown',
  'merchant_reminded',
  'merchant_user_unlocked',
  'merchant_user_password_reset',
  'merchant_user_invite_resent',
  'merchant_user_sessions_ended',
  'merchant_user_blocked',
  'merchant_user_unblocked',
  'registration_reminded',
  'registration_sent_to_agent',
  'ticket_replied',
  'ticket_closed',
  'photos_approved',
  'photos_rejected',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditEntry {
  id: string;
  at: ISODate;
  actor: StaffRef;
  action: AuditAction;
  target: string;
}

export interface AuditFilters extends PageQuery {
  actorId?: string;
  action?: AuditAction;
}
