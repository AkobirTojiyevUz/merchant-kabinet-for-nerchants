import type { AuditAction } from '@/features/staff/types';
import type { StaffRef } from '@/shared/types/domain';
import { createStore, nextId, now } from '@uzcard/mock-kit';
import { createSeed, strip, type ApprovalRecord } from './seed';

export { nextId, now, strip };

const store = createStore('uzcard-admin.mock-db.v5', createSeed);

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

function setMerchantBlocked(merchantId: string, blocked: boolean) {
  const merchant = findMerchant(merchantId);
  if (!merchant) return;
  merchant.status = blocked ? 'blocked' : 'active';
  if (blocked) db.terminalErrors = db.terminalErrors.filter((e) => e.merchantId !== merchantId);
  merchant.terminalList = merchant.terminalList.map((t) => {
    if (blocked && t.status !== 'rejected' && t.status !== 'not_connected')
      return { ...t, status: 'suspended', reason: 'merchant_blocked' };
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
        v.document === payload.document && (v.status === 'current' || v.status === 'signing')
          ? { ...v, status: 'previous', signDeadline: null }
          : v,
      );
      db.offerVersions.unshift({ ...payload.version, id: nextId('ov') });
      break;
    case 'offer_withdraw':
      withdrawOfferVersion(payload.versionId);
      break;
    case 'product_hide':
    case 'product_show': {
      const product = db.products.find((p) => p.code === payload.product);
      if (product) product.status = payload.kind === 'product_hide' ? 'hidden' : 'published';
      break;
    }
    case 'bank_block':
    case 'bank_unblock': {
      const bank = db.banks.find((b) => b.id === payload.bankId);
      if (bank) bank.status = payload.kind === 'bank_block' ? 'blocked' : 'active';
      break;
    }
    case 'terminal_suspend': {
      const terminal = findMerchant(payload.merchantId)?.terminalList.find((t) => t.tid === payload.tid);
      if (terminal) Object.assign(terminal, { status: 'suspended', reason: 'admin_suspended' });
      db.terminalErrors = db.terminalErrors.filter((e) => e.tid !== payload.tid);
      break;
    }
    case 'merchant_2fa_reset': {
      const user = findMerchant(payload.merchantId)?.users.find((u) => u.id === payload.userId);
      if (user) user.twoFactor = false;
      break;
    }
  }
}

/** Approvals on a terminal or a cabinet user flag the object itself, not the whole merchant. */
function clearObjectFlag(approval: ApprovalRecord) {
  const { payload } = approval;
  if (payload.kind === 'terminal_suspend') {
    const terminal = findMerchant(payload.merchantId)?.terminalList.find((t) => t.tid === payload.tid);
    if (terminal) terminal.awaitingApproval = false;
  }
  if (payload.kind === 'merchant_2fa_reset') {
    const user = findMerchant(payload.merchantId)?.users.find((u) => u.id === payload.userId);
    if (user) user.twoFactorResetPending = false;
  }
}

/** Merchants go back to the latest earlier version of the same document. */
function withdrawOfferVersion(versionId: string) {
  const withdrawn = db.offerVersions.find((v) => v.id === versionId);
  if (!withdrawn) return;
  withdrawn.status = 'withdrawn';
  withdrawn.signDeadline = null;
  withdrawn.unsigned = null;
  const fallback = db.offerVersions
    .filter((v) => v.document === withdrawn.document && v.status === 'previous')
    .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
  if (fallback && !db.offerVersions.some((v) => v.document === withdrawn.document && v.status === 'current'))
    fallback.status = 'current';
}

export function closeApproval(id: string) {
  const approval = db.approvals.find((a) => a.id === id);
  db.approvals = db.approvals.filter((a) => a.id !== id);
  const merchant = approval?.merchantId ? findMerchant(approval.merchantId) : undefined;
  if (merchant?.pendingApproval?.id === id) merchant.pendingApproval = null;
  if (approval) clearObjectFlag(approval);
  return approval;
}
