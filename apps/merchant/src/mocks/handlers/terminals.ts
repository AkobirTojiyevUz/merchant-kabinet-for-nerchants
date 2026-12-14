import { fail, nextId, noContent, now } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type {
  ChangePreview,
  ChangeRequest,
  ConditionOp,
  HistoryEntry,
  HistoryEvent,
  NewTerminalsConnect,
  SkipReason,
  TerminalRow,
} from '@/features/terminals/types';
import type { InstallmentTerm, ProductCode } from '@/shared/types/domain';
import type { IslamicCondition, TerminalProduct } from '@/shared/types/entities';
import { db, inScope, merchantRoute, terminalView } from '../core/db';
import type { MemberRecord, MerchantRecord, StoredTerminal, UserRecord } from '../core/seed';
import { productInfo, productOfferSigned } from './products';

/** Processing answers a few seconds after a command. */
const PROCESSING_DELAY_MS = 3_000;

type Signed<T> = T & { signature: string };
type TidParams = { tid: string };

/* ───────────── history ───────────── */

function log(
  t: StoredTerminal,
  event: HistoryEvent,
  params: Record<string, string> = {},
  actor: string | null = null,
) {
  t.history.unshift({ at: now(), text: JSON.stringify({ event, params }), actor });
}

function readHistory(t: StoredTerminal): HistoryEntry[] {
  return t.history.map(({ at, text, actor }) => {
    try {
      const { event, params } = JSON.parse(text) as Pick<HistoryEntry, 'event' | 'params'>;
      return { at, event, params, actor };
    } catch {
      return { at, event: text as HistoryEvent, params: {}, actor };
    }
  });
}

const timedOutBefore = (t: StoredTerminal, product: ProductCode) =>
  readHistory(t).some((h) => h.event === 'timeout' && h.params.product === product);

/* ───────────── processing simulator ───────────── */

const pending = (): TerminalProduct => ({ status: 'pending', reason: null, updatedAt: now() });

/**
 * Settles commands older than the processing delay. TIDs ending in 2 time out
 * on the first attempt so the retry path can be tried.
 */
function settle(merchantId: string) {
  const due = dayjs().subtract(PROCESSING_DELAY_MS, 'millisecond');
  for (const t of db.terminals.filter((x) => x.merchantId === merchantId)) {
    for (const product of ['uzcard', 'islamic'] as const) {
      const state = t.products[product];
      if (!state) continue;
      if (product === 'islamic' && t.products.islamic) {
        t.products.islamic.conditions = t.products.islamic.conditions.map((c) =>
          c.status === 'pending' && dayjs(state.updatedAt).isBefore(due) ? { ...c, status: 'active' } : c,
        );
      }
      if (state.status !== 'pending' || dayjs(state.updatedAt).isAfter(due)) continue;
      const fails = t.tid.endsWith('2') && !timedOutBefore(t, product);
      Object.assign(state, {
        status: fails ? 'error' : 'active',
        reason: fails ? 'processing_timeout' : null,
        updatedAt: now(),
      });
      log(t, fails ? 'timeout' : 'applied', { product });
    }
  }
}

/* ───────────── views & rules ───────────── */

const branchOf = (id: string | null) => db.branches.find((b) => b.id === id);

function rowOf(t: StoredTerminal): TerminalRow {
  const b = branchOf(t.branchId);
  return { ...terminalView(t), branch: b ? { id: b.id, name: b.name, shortName: b.shortName } : null };
}

const visibleTerminals = (merchantId: string, member: MemberRecord) =>
  db.terminals.filter((t) => t.merchantId === merchantId && inScope(member, t.branchId));

function findTerminal(merchantId: string, member: MemberRecord, tid: string) {
  return visibleTerminals(merchantId, member).find((t) => t.tid === tid);
}

function skipReason(
  t: StoredTerminal,
  action: ChangeRequest['action'],
  product: ProductCode,
): SkipReason | null {
  const view = terminalView(t);
  const state = view.products[product];
  if (action === 'disable') return !state || state.status === 'rejected' ? 'not_connected' : null;
  if (view.products.uzcard?.status === 'rejected') return 'mcc';
  if (state) return 'already';
  if (product === 'islamic' && view.products.uzcard?.status === 'error') return 'uzcard_error';
  return null;
}

const islamicConditions = (terms: InstallmentTerm[] = []): IslamicCondition[] => [
  { term: 3, source: 'default', status: 'pending' },
  ...[...new Set(terms)]
    .filter((x) => x !== 3)
    .sort((a, b) => a - b)
    .map((term) => ({ term, source: 'merchant' as const, status: 'pending' as const })),
];

function connect(
  t: StoredTerminal,
  product: ProductCode,
  terms: InstallmentTerm[] | undefined,
  actor: string,
) {
  if (product === 'uzcard') t.products.uzcard = pending();
  else t.products.islamic = { ...pending(), conditions: islamicConditions(terms) };
  log(t, 'connect', { product }, actor);
}

function signLog(merchant: MerchantRecord, user: UserRecord, items: string[]) {
  db.signLog.unshift({ id: nextId('sl'), merchantId: merchant.id, at: now(), items, signer: user.shortName });
}

function signProductOffer(merchant: MerchantRecord, product: ProductCode) {
  const info = productInfo(product);
  db.signatures.push({
    merchantId: merchant.id,
    offerId: info.offerId,
    signedAt: now(),
    docNumber: `MP-${dayjs().format('DDMM')}-${String(Date.now()).slice(-6)}`,
  });
}

const blocked = (merchant: MerchantRecord) =>
  merchant.status === 'blocked' ? fail(409, 'merchant_blocked', 'Merchant is blocked') : null;

/* ───────────── routes ───────────── */

export const terminalsHandlers = [
  merchantRoute('get', '/terminals', { permission: 'termView' }, ({ merchant, member }) => {
    settle(merchant.id);
    const branches = db.branches
      .filter((b) => b.merchantId === merchant.id && !b.archived && inScope(member, b.id))
      .map(({ id, name, shortName }) => ({ id, name, shortName }));
    return HttpResponse.json({ items: visibleTerminals(merchant.id, member).map(rowOf), branches });
  }),

  merchantRoute('get', '/terminals/new', { permission: 'termManage' }, ({ merchant }) =>
    HttpResponse.json({
      items: db.newTerminals
        .filter((n) => n.merchantId === merchant.id)
        .map(({ merchantId: _m, ...rest }) => rest),
      products: (['uzcard', 'islamic'] as const).filter((p) => productOfferSigned(merchant.id, p)),
    }),
  ),

  merchantRoute('post', '/terminals/sync', { permission: 'termManage' }, ({ merchant }) =>
    HttpResponse.json({ found: db.newTerminals.filter((n) => n.merchantId === merchant.id).length }),
  ),

  merchantRoute(
    'post',
    '/terminals/new/connect',
    { ownerOnly: true },
    async ({ request, merchant, user }) => {
      const body = (await request.json()) as Signed<NewTerminalsConnect>;
      const fresh = db.newTerminals.filter((n) => n.merchantId === merchant.id && body.tids.includes(n.tid));
      if (!fresh.length) return fail(404, 'not_found', 'Nothing to connect');
      if (body.products.some((p) => !productOfferSigned(merchant.id, p)))
        return fail(409, 'offer_required', 'Product offer is not signed');

      for (const n of fresh) {
        const stored: StoredTerminal = {
          ...n,
          name: null,
          mcc: '5732',
          branchId: branchOf(body.branchId)?.id ?? null,
          products: { uzcard: null, islamic: null },
          history: [],
        };
        log(stored, 'synced');
        if (stored.branchId)
          log(stored, 'bound', { branch: branchOf(stored.branchId)!.name }, user.shortName);
        body.products.forEach((p) => connect(stored, p, undefined, user.shortName));
        db.terminals.push(stored);
      }
      db.newTerminals = db.newTerminals.filter((n) => !fresh.includes(n));
      signLog(merchant, user, [`connect ${body.products.join(', ')}: ${fresh.map((n) => n.tid).join(', ')}`]);
      return HttpResponse.json({ connected: fresh.length });
    },
  ),

  merchantRoute<TidParams>(
    'get',
    '/terminals/:tid',
    { permission: 'termView' },
    ({ params, merchant, member }) => {
      settle(merchant.id);
      const t = findTerminal(merchant.id, member, params.tid);
      return t
        ? HttpResponse.json({ terminal: rowOf(t), history: readHistory(t) })
        : fail(404, 'not_found', 'Terminal not found');
    },
  ),

  merchantRoute<TidParams>(
    'post',
    '/terminals/:tid/retry',
    { permission: 'termManage' },
    async ({ params, request, merchant, member, user }) => {
      const t = findTerminal(merchant.id, member, params.tid);
      if (!t) return fail(404, 'not_found', 'Terminal not found');
      const { product } = (await request.json()) as { product: ProductCode };
      const state = t.products[product];
      if (state?.status !== 'error') return fail(409, 'invalid_state', 'Nothing to retry');
      Object.assign(state, pending());
      log(t, 'retry', { product }, user.shortName);
      return noContent();
    },
  ),

  /** A label for the cabinet only; an empty name falls back to the TID. */
  merchantRoute<TidParams>(
    'put',
    '/terminals/:tid/name',
    { permission: 'termManage' },
    async ({ params, request, merchant, member, user }) => {
      const t = findTerminal(merchant.id, member, params.tid);
      if (!t) return fail(404, 'not_found', 'Terminal not found');
      const name = ((await request.json()) as { name: string }).name.trim().slice(0, 40);
      t.name = name || null;
      log(t, 'renamed', { name: name || t.tid }, user.shortName);
      return noContent();
    },
  ),

  merchantRoute<TidParams>(
    'put',
    '/terminals/:tid/branch',
    { permission: 'branches' },
    async ({ params, request, merchant, member, user }) => {
      const t = findTerminal(merchant.id, member, params.tid);
      const { branchId } = (await request.json()) as { branchId: string };
      const target = db.branches.find(
        (b) => b.id === branchId && b.merchantId === merchant.id && !b.archived,
      );
      if (!t || !target) return fail(404, 'not_found', 'Terminal or branch not found');
      const from = branchOf(t.branchId);
      t.branchId = target.id;
      log(t, from ? 'moved' : 'bound', { branch: target.name, from: from?.name ?? '' }, user.shortName);
      return noContent();
    },
  ),

  merchantRoute(
    'post',
    '/product-changes/preview',
    { permission: 'termManage' },
    async ({ request, merchant, member }) => {
      const { action, product, tids } = (await request.json()) as ChangeRequest;
      const preview: ChangePreview = {
        rows: visibleTerminals(merchant.id, member)
          .filter((t) => tids.includes(t.tid))
          .map((t) => ({
            tid: t.tid,
            branchName: branchOf(t.branchId)?.name ?? null,
            skip: skipReason(t, action, product),
          })),
        offerRequired:
          action === 'connect' && !productOfferSigned(merchant.id, product)
            ? { version: productInfo(product).offerVersion }
            : null,
        ratePercent: productInfo(product).ratePercent,
      };
      return HttpResponse.json(preview);
    },
  ),

  merchantRoute(
    'post',
    '/product-changes',
    { ownerOnly: true },
    async ({ request, merchant, member, user }) => {
      const denied = blocked(merchant);
      if (denied) return denied;
      const { action, product, tids, terms } = (await request.json()) as Signed<ChangeRequest>;
      const targets = visibleTerminals(merchant.id, member).filter(
        (t) => tids.includes(t.tid) && !skipReason(t, action, product),
      );
      if (!targets.length) return fail(409, 'nothing_to_apply', 'No eligible terminals');

      if (action === 'connect' && !productOfferSigned(merchant.id, product))
        signProductOffer(merchant, product);
      for (const t of targets) {
        if (action === 'connect') connect(t, product, terms, user.shortName);
        else {
          t.products[product] = null;
          log(t, 'disable', { product }, user.shortName);
        }
      }
      signLog(merchant, user, [`${action} ${product}: ${targets.map((t) => t.tid).join(', ')}`]);
      return HttpResponse.json({ applied: targets.length });
    },
  ),

  merchantRoute<TidParams>(
    'post',
    '/terminals/:tid/islamic-conditions',
    { ownerOnly: true },
    async ({ params, request, merchant, member, user }) => {
      const denied = blocked(merchant);
      if (denied) return denied;
      const t = findTerminal(merchant.id, member, params.tid);
      const islamic = t?.products.islamic;
      if (!t || !islamic) return fail(404, 'not_found', 'Islamic installment is not connected');

      const change = (await request.json()) as Signed<ConditionOp>;
      const has = (term: InstallmentTerm) => islamic.conditions.some((c) => c.term === term);
      const removable = (term: InstallmentTerm) =>
        islamic.conditions.some((c) => c.term === term && c.source === 'merchant');
      const add = (term: InstallmentTerm) => {
        islamic.conditions = [
          ...islamic.conditions,
          { term, source: 'merchant' as const, status: 'pending' as const },
        ].sort((a, b) => a.term - b.term);
        islamic.updatedAt = now();
      };

      if (change.op === 'add') {
        if (has(change.term)) return fail(409, 'duplicate', 'Condition already exists');
        add(change.term);
        log(t, 'condition_add', { term: String(change.term) }, user.shortName);
      } else if (change.op === 'remove') {
        if (!removable(change.term)) return fail(409, 'locked', 'Default condition cannot be removed');
        islamic.conditions = islamic.conditions.filter((c) => c.term !== change.term);
        log(t, 'condition_remove', { term: String(change.term) }, user.shortName);
      } else {
        if (!removable(change.term) || has(change.newTerm))
          return fail(409, 'invalid_swap', 'Cannot swap these conditions');
        islamic.conditions = islamic.conditions.filter((c) => c.term !== change.term);
        add(change.newTerm);
        log(
          t,
          'condition_swap',
          { term: String(change.term), newTerm: String(change.newTerm) },
          user.shortName,
        );
      }
      signLog(merchant, user, [`islamic condition ${change.op} · ${t.tid}`]);
      return noContent();
    },
  ),
];
