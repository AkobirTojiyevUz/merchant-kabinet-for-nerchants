import type { Approval } from '@/features/approvals/types';
import type { AuditAction } from '@/features/staff/types';
import type { StaffRef } from '@/shared/types/domain';
import { createStore, nextId, now } from '@uzcard/mock-kit';
import { createSeed, type ApprovalRecord } from './seed';

export { nextId, now };

const store = createStore('uzcard-admin.mock-db', createSeed);

/** Mock backend state; survives reloads and re-logins as another employee (four-eyes checks). */
export const db = store.data;
export const persistDb = store.persist;

export function findMerchant(id: string) {
  return db.merchants.find((m) => m.id === id);
}

export function writeAudit(actor: StaffRef, action: AuditAction, target: string) {
  db.audit.unshift({ id: nextId('l'), at: now(), actor, action, target });
}

export function openApproval(actor: StaffRef, draft: Omit<ApprovalRecord, 'id' | 'createdBy' | 'createdAt'>) {
  const approval: ApprovalRecord = { ...draft, id: nextId('a'), createdBy: actor, createdAt: now() };
  db.approvals.unshift(approval);
  if (approval.merchantId) {
    const merchant = findMerchant(approval.merchantId);
    if (merchant) merchant.pendingApproval = strip(approval);
  }
  writeAudit(actor, 'approval_requested', approval.target);
  return strip(approval);
}

/** The payload is server-internal; clients only see the public approval shape. */
export function strip(record: ApprovalRecord): Approval {
  const { id, kind, target, merchantId, reason, createdBy, createdAt } = record;
  return { id, kind, target, merchantId, reason, createdBy, createdAt };
}

function setMerchantBlocked(merchantId: string, blocked: boolean) {
  const merchant = findMerchant(merchantId);
  if (!merchant) return;
  merchant.status = blocked ? 'blocked' : 'active';
  if (blocked) db.terminalErrors = db.terminalErrors.filter((e) => e.merchantId !== merchantId);
  merchant.terminalList = merchant.terminalList.map((t) => {
    if (blocked && t.status !== 'rejected') return { ...t, status: 'suspended', reason: 'merchant_blocked' };
    if (!blocked && t.reason === 'merchant_blocked') return { ...t, status: 'active', reason: undefined };
    return t;
  });
}

/** What happens on the server once the second employee confirms. */
export function applyApproval(approval: ApprovalRecord) {
  const { payload } = approval;
  switch (payload.kind) {
    case 'merchant_block':
    case 'merchant_unblock':
      setMerchantBlocked(payload.merchantId, payload.kind === 'merchant_block');
      break;
    case 'channel_reassign': {
      const merchant = findMerchant(payload.merchantId);
      if (!merchant) break;
      const { channel, ownerId, comment } = payload.change;
      const owner = [...db.agents, ...db.banks].find((o) => o.id === ownerId);
      merchant.binding = { channel, owner: owner && { id: owner.id, name: owner.name }, since: now() };
      merchant.channelHistory.unshift({
        at: now(),
        binding: merchant.binding,
        by: approval.createdBy.name,
        note: comment,
      });
      break;
    }
    case 'whitelist_remove':
      db.reconciliation = db.reconciliation.filter((r) => r.id !== payload.mismatchId);
      break;
    case 'offer_publish':
      db.offerVersions = db.offerVersions.map((v) =>
        v.document === payload.document && v.status !== 'previous'
          ? { ...v, status: 'previous', signDeadline: null }
          : v,
      );
      db.offerVersions.unshift({ ...payload.version, id: nextId('ov') });
      break;
  }
}

export function closeApproval(id: string) {
  const approval = db.approvals.find((a) => a.id === id);
  db.approvals = db.approvals.filter((a) => a.id !== id);
  const merchant = approval?.merchantId ? findMerchant(approval.merchantId) : undefined;
  if (merchant?.pendingApproval?.id === id) merchant.pendingApproval = null;
  return approval;
}
