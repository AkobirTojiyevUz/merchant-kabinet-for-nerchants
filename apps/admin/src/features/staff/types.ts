import type { ISODate, PageQuery, StaffRef, StaffRole } from '@/shared/types/domain';

export interface StaffMember {
  id: string;
  name: string;
  login: string;
  role: StaffRole;
  lastLoginAt: ISODate | null;
  status: 'active' | 'session_closed' | 'blocked';
}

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
  'agent_created',
  'agent_blocked',
  'agent_unblocked',
  'leads_transferred',
  'bank_created',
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
