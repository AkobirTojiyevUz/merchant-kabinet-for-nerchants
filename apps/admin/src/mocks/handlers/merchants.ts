import { HttpResponse } from 'msw';
import type { MerchantDetails, MerchantListItem, ReassignPayload } from '@/features/merchants/types';
import { db, findMerchant, openApproval, writeAudit } from '../db';
import { fail, includesText, paginate, secured } from '../http';

type IdParams = { id: string };

/** The real backend stores the reason as a code; the approval list shows its label. */
const REASSIGN_REASON_TEXT: Record<ReassignPayload['reason'], string> = {
  agent_left: 'Агент уволился',
  binding_mistake: 'Ошибка закрепления',
  channel_dispute: 'Спор между каналами',
};

const toListItem = (m: MerchantDetails): MerchantListItem => ({
  id: m.id,
  name: m.name,
  inn: m.inn,
  region: m.region,
  status: m.status,
  binding: m.binding,
  products: m.products,
  terminals: m.terminals,
  unsignedOffers: m.unsignedOffers,
});

function withCounters(merchant: MerchantDetails): MerchantDetails {
  const count = (status: string) => merchant.terminalList.filter((t) => t.status === status).length;
  return {
    ...merchant,
    terminals: {
      total: merchant.terminalList.length,
      active: count('active'),
      error: count('error'),
      rejected: count('rejected'),
    },
  };
}

const EXACT_FILTERS: [param: string, read: (m: MerchantDetails) => string][] = [
  ['status', (m) => m.status],
  ['channel', (m) => m.binding.channel],
  ['region', (m) => m.region],
];

export const merchantHandlers = [
  secured.get('/merchants', 'merchants.view', ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search') ?? '';
    const exact = EXACT_FILTERS.flatMap(([param, read]) => {
      const value = url.searchParams.get(param);
      return value ? [(m: MerchantDetails) => read(m) === value] : [];
    });

    const rows = db.merchants
      .filter((m) => !search || includesText(m.name, search) || includesText(m.inn, search))
      .filter((m) => exact.every((matches) => matches(m)))
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
      .map((m) => toListItem(withCounters(m)));

    return HttpResponse.json(paginate(rows, url));
  }),

  secured.get<IdParams>('/merchants/:id', 'merchants.view', ({ params }) => {
    const merchant = findMerchant(params.id);
    return merchant
      ? HttpResponse.json(withCounters(merchant))
      : fail(404, 'not_found', 'Merchant not found');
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
