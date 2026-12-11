import { findSubcategory } from '@uzcard/ui';
import { HttpResponse } from 'msw';
import type {
  Branch,
  BranchView,
  CategoryLabel,
  MerchantDetails,
  MerchantRow,
  MerchantUserAction,
  ReassignPayload,
} from '@/features/merchants/types';
import { db, findMerchant, openApproval, writeAudit } from '../db';
import { fail, includesText, paginate, secured } from '../http';
import { terminalCounts } from '../seed';

type IdParams = { id: string };

/** The real backend stores the reason as a code; the approval list shows its label. */
const REASSIGN_REASON_TEXT: Record<ReassignPayload['reason'], string> = {
  agent_left: 'Агент уволился',
  binding_mistake: 'Ошибка закрепления',
  channel_dispute: 'Спор между каналами',
};

export function categoryLabel(key: string): CategoryLabel | null {
  const found = findSubcategory(db.categories, key);
  return found ? { group: found.group.name, subcategory: found.subcategory.name } : null;
}

const toRow = (m: MerchantDetails): MerchantRow => ({
  id: m.id,
  name: m.name,
  brand: m.brand,
  inn: m.inn,
  region: m.region,
  category: m.category,
  categoryName: categoryLabel(m.category),
  status: m.status,
  stage: m.stage,
  binding: m.binding,
  products: m.products,
  terminals: terminalCounts(m.terminalList),
  branches: m.branchList.length,
  branchesByAgent: m.branchesByAgent,
  unsignedOffers: m.unsignedOffers,
});

/**
 * A branch is shown to buyers once it has an address, a map point, opening hours
 * and at least one terminal that accepts installments.
 */
function branchView(merchant: MerchantDetails, branch: Branch): BranchView {
  const terminals = merchant.terminalList.filter((t) => t.branchId === branch.id);
  const publishable =
    !!branch.address && !!branch.location && !!branch.hours && terminals.some((t) => t.status === 'active');
  return {
    ...branch,
    terminals: terminals.length,
    visibility: branch.hidden ? 'hidden' : publishable ? 'live' : 'unpublished',
  };
}

const EXACT_FILTERS: [param: string, read: (m: MerchantDetails) => string][] = [
  ['status', (m) => m.status],
  ['channel', (m) => m.binding.channel],
  ['region', (m) => m.region],
  ['category', (m) => m.category],
  ['group', (m) => m.category.split('.')[0]],
];

const findTerminal = (tid: string) => {
  const merchant = db.merchants.find((m) => m.terminalList.some((t) => t.tid === tid));
  return merchant && { merchant, terminal: merchant.terminalList.find((t) => t.tid === tid)! };
};

const USER_AUDIT = {
  unlock: 'merchant_user_unlocked',
  reset_password: 'merchant_user_password_reset',
  resend_invite: 'merchant_user_invite_resent',
  end_sessions: 'merchant_user_sessions_ended',
  block: 'merchant_user_blocked',
  unblock: 'merchant_user_unblocked',
} as const;

export const merchantHandlers = [
  secured.get('/merchants', 'merchants.view', ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search') ?? '';
    const exact = EXACT_FILTERS.flatMap(([param, read]) => {
      const value = url.searchParams.get(param);
      return value ? [(m: MerchantDetails) => read(m) === value] : [];
    });

    const rows = db.merchants
      .filter(
        (m) =>
          !search ||
          includesText(m.name, search) ||
          includesText(m.brand, search) ||
          includesText(m.inn, search),
      )
      .filter((m) => exact.every((matches) => matches(m)))
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
      .map(toRow);

    return HttpResponse.json(paginate(rows, url));
  }),

  /** Category tree for list filters: names only, so every role that sees merchants can filter. */
  secured.get('/merchants/categories', 'merchants.view', () =>
    HttpResponse.json(
      db.categories.map((g) => ({
        key: g.key,
        name: g.name,
        subcategories: g.subcategories.map((s) => ({ key: s.key, name: s.name })),
      })),
    ),
  ),

  secured.get<IdParams>('/merchants/:id', 'merchants.view', ({ params }) => {
    const merchant = findMerchant(params.id);
    if (!merchant) return fail(404, 'not_found', 'Merchant not found');
    return HttpResponse.json({
      ...merchant,
      terminals: terminalCounts(merchant.terminalList),
      branchList: merchant.branchList.map((b) => branchView(merchant, b)),
      subcategory: findSubcategory(db.categories, merchant.category)?.subcategory ?? null,
      categoryName: categoryLabel(merchant.category),
    });
  }),

  ...(['block', 'unblock'] as const).map((action) =>
    secured.post<IdParams>(
      `/merchants/:id/${action}`,
      'merchants.manage',
      async ({ params, request, user: { actor } }) => {
        const merchant = findMerchant(params.id);
        if (!merchant) return fail(404, 'not_found', 'Merchant not found');
        if (merchant.pendingApproval)
          return fail(409, 'approval_pending', 'Another action is awaiting approval');
        if ((merchant.status === 'blocked') === (action === 'block'))
          return fail(409, 'invalid_state', 'Status already set');

        const { reason } = (await request.json()) as { reason: string };
        const kind = action === 'block' ? 'merchant_block' : 'merchant_unblock';
        return HttpResponse.json(
          openApproval(actor, {
            kind,
            target: merchant.name,
            merchantId: merchant.id,
            reason,
            payload: { kind, merchantId: merchant.id },
          }),
          { status: 202 },
        );
      },
    ),
  ),

  secured.post<IdParams>(
    '/merchants/:id/channel',
    'merchants.manage',
    async ({ params, request, user: { actor } }) => {
      const merchant = findMerchant(params.id);
      if (!merchant) return fail(404, 'not_found', 'Merchant not found');
      const change = (await request.json()) as ReassignPayload;
      const owner = [...db.agents, ...db.banks].find((o) => o.id === change.ownerId);
      const target = `${merchant.name} → ${owner?.name ?? change.channel}`;

      return HttpResponse.json(
        openApproval(actor, {
          kind: 'channel_reassign',
          target,
          merchantId: merchant.id,
          reason: [REASSIGN_REASON_TEXT[change.reason], change.comment].filter(Boolean).join(' · '),
          payload: { kind: 'channel_reassign', merchantId: merchant.id, change },
        }),
        { status: 202 },
      );
    },
  ),

  secured.post<IdParams>('/merchants/:id/remind', 'merchants.manage', ({ params, user: { actor } }) => {
    const merchant = findMerchant(params.id);
    if (!merchant) return fail(404, 'not_found', 'Merchant not found');
    writeAudit(actor, 'merchant_reminded', merchant.name);
    return new HttpResponse(null, { status: 204 });
  }),

  secured.post<IdParams & { branchId: string; action: string }>(
    '/merchants/:id/branches/:branchId/:action',
    'merchants.manage',
    ({ params, user: { actor } }) => {
      const merchant = findMerchant(params.id);
      const branch = merchant?.branchList.find((b) => b.id === params.branchId);
      if (!merchant || !branch) return fail(404, 'not_found', 'Branch not found');
      if (params.action !== 'hide' && params.action !== 'show')
        return fail(404, 'not_found', 'Unknown action');
      branch.hidden = params.action === 'hide';
      writeAudit(
        actor,
        branch.hidden ? 'branch_hidden' : 'branch_shown',
        `${branch.name} · ${merchant.name}`,
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.post<IdParams & { userId: string }>(
    '/merchants/:id/users/:userId',
    'merchants.manage',
    async ({ params, request, user: { actor } }) => {
      const merchant = findMerchant(params.id);
      const user = merchant?.users.find((u) => u.id === params.userId);
      if (!merchant || !user) return fail(404, 'not_found', 'User not found');
      const { action, reason } = (await request.json()) as { action: MerchantUserAction; reason?: string };
      const target = `${user.name} · ${merchant.name}`;

      if (action === 'reset_2fa') {
        if (!user.twoFactor || user.twoFactorResetPending)
          return fail(409, 'invalid_state', 'Two-factor reset is not available');
        user.twoFactorResetPending = true;
        return HttpResponse.json(
          openApproval(actor, {
            kind: 'merchant_2fa_reset',
            target,
            reason: reason ?? 'Пользователь потерял доступ к телефону',
            payload: { kind: 'merchant_2fa_reset', merchantId: merchant.id, userId: user.id },
          }),
          { status: 202 },
        );
      }

      const allowed: Record<Exclude<MerchantUserAction, 'reset_2fa'>, boolean> = {
        unlock: user.status === 'locked',
        reset_password: user.status === 'active' || user.status === 'locked',
        resend_invite: user.status === 'invited',
        end_sessions: user.status !== 'invited',
        block: user.status !== 'blocked',
        unblock: user.status === 'blocked',
      };
      if (!allowed[action]) return fail(409, 'invalid_state', 'Action is not available');
      if (action === 'unlock' || action === 'unblock') user.status = 'active';
      if (action === 'block') user.status = 'blocked';
      writeAudit(actor, USER_AUDIT[action], target);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.post<{ tid: string }>('/terminals/:tid/retry', 'terminals.retry', ({ params, user: { actor } }) => {
    if (!db.whitelist.enabled) return fail(409, 'whitelist_paused', 'Whitelist connections are paused');
    const merchant = db.merchants.find((m) => m.terminalList.some((t) => t.tid === params.tid));
    if (!merchant) return fail(404, 'not_found', 'Terminal not found');

    merchant.terminalList = merchant.terminalList.map((t) =>
      t.tid === params.tid && t.status === 'error' ? { ...t, status: 'active', reason: undefined } : t,
    );
    db.terminalErrors = db.terminalErrors.filter((e) => e.tid !== params.tid);
    writeAudit(actor, 'terminal_retry', `TID ${params.tid}`);
    return new HttpResponse(null, { status: 204 });
  }),

  secured.post<{ tid: string }>(
    '/terminals/:tid/suspend',
    'merchants.manage',
    async ({ params, request, user: { actor } }) => {
      const found = findTerminal(params.tid);
      if (!found) return fail(404, 'not_found', 'Terminal not found');
      const { merchant, terminal } = found;
      if (terminal.status !== 'active' || terminal.awaitingApproval)
        return fail(409, 'invalid_state', 'Only an active terminal can be suspended');
      const { reason } = (await request.json()) as { reason: string };
      terminal.awaitingApproval = true;
      return HttpResponse.json(
        openApproval(actor, {
          kind: 'terminal_suspend',
          target: `TID ${terminal.tid} · ${merchant.name}`,
          reason,
          payload: { kind: 'terminal_suspend', merchantId: merchant.id, tid: terminal.tid },
        }),
        { status: 202 },
      );
    },
  ),

  /** Resuming is safe, so it needs no second employee. */
  secured.post<{ tid: string }>(
    '/terminals/:tid/resume',
    'merchants.manage',
    ({ params, user: { actor } }) => {
      const found = findTerminal(params.tid);
      if (!found || found.terminal.reason !== 'admin_suspended')
        return fail(409, 'invalid_state', 'Terminal is not suspended by Uzcard');
      Object.assign(found.terminal, { status: 'active', reason: undefined });
      writeAudit(actor, 'terminal_resumed', `TID ${params.tid}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.get('/channel-owners', 'merchants.view', () =>
    HttpResponse.json([
      ...db.agents
        .filter((a) => a.status === 'active')
        .map((a) => ({ id: a.id, name: a.name, channel: 'agent' })),
      ...db.banks
        .filter((b) => b.status === 'active')
        .map((b) => ({ id: b.id, name: b.name, channel: 'bank' })),
    ]),
  ),
];
