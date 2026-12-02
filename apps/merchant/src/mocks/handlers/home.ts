import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { ChecklistItem, Dashboard, Metric, Overview, ProductAggregate } from '@/features/home/types';
import type { InstallmentTerm, ProductCode, ProductStatus } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';
import {
  branchView,
  db,
  merchantRoute,
  pendingOffer,
  signatureState,
  terminalsOf,
  terminalView,
} from '../core/db';
import {
  OPS_DOWN,
  operationsStore,
  opsUnavailable,
  visibleOperations,
  withLabel,
  type StoredOperation,
} from './operations';

const OVERALL_ORDER: ProductStatus[] = ['error', 'rejected', 'suspended', 'pending', 'active'];

const productStatuses = (t: Terminal) =>
  [t.products.uzcard?.status, t.products.islamic?.status].filter((s): s is ProductStatus => !!s);

const overall = (t: Terminal) => OVERALL_ORDER.find((s) => productStatuses(t).includes(s)) ?? 'none';

function aggregate(terminals: Terminal[], product: ProductCode): ProductAggregate {
  const statuses = terminals
    .map((t) => t.products[product]?.status)
    .filter((s): s is ProductStatus => !!s && s !== 'rejected');
  if (!statuses.length) return 'none';
  return (['active', 'suspended', 'pending'] as const).find((s) => statuses.includes(s)) ?? 'error';
}

const liveBranchesOf = (merchantId: string) =>
  db.branches.filter((b) => b.merchantId === merchantId && !b.archived).map(branchView);

/** A terminal counts as connected when at least one product works and nothing is broken or waiting. */
const connected = (t: Terminal) =>
  productStatuses(t).includes('active') &&
  !productStatuses(t).some((s) => s === 'error' || s === 'pending' || s === 'suspended');

function checklist(merchantId: string, terminals: Terminal[]): ChecklistItem[] {
  const merchant = db.merchants.find((m) => m.id === merchantId)!;
  const branches = liveBranchesOf(merchantId);
  const eligible = terminals.filter((t) => t.products.uzcard?.status !== 'rejected');
  const errors = eligible.filter((t) => overall(t) === 'error').length;
  const platform = signatureState(merchantId, 'of-platform-1.0');
  const uzcardSigned = db.offers
    .filter((o) => o.document === 'uzcard')
    .some((o) => signatureState(merchantId, o.id).state === 'signed');
  const firstSale = operationsStore.data.operations
    .filter((op) => op.merchantId === merchantId && op.status === 'ok')
    .reduce<string | null>((first, op) => (!first || op.at < first ? op.at : first), null);
  const staffRoles = db.roles
    .filter((r) => r.merchantId === merchantId && (r.system === 'cashier' || r.system === null))
    .map((r) => r.id);
  const visible = branches.filter((b) => b.publication.state === 'visible').length;

  return [
    {
      step: 'offers',
      done: platform.state === 'signed' && uzcardSigned,
      params: { date: platform.signedAt ?? '' },
    },
    {
      step: 'terminals',
      done: eligible.length > 0 && eligible.every(connected),
      params: {
        active: String(eligible.filter(connected).length),
        total: String(eligible.length),
        error: String(errors),
      },
    },
    {
      step: 'branches',
      done: branches.length > 0 && visible === branches.length,
      params: { visible: String(visible), total: String(branches.length) },
    },
    { step: 'firstSale', done: !!firstSale, params: { date: firstSale ?? '' } },
    { step: 'logo', done: merchant.logo.status === 'ok', params: { status: merchant.logo.status } },
    {
      step: 'cashiers',
      done: db.members.some(
        (m) =>
          m.merchantId === merchantId &&
          (m.status === 'active' || m.status === 'invited') &&
          staffRoles.includes(m.roleId),
      ),
      params: {},
    },
    { step: 'materials', done: false, params: {} },
  ];
}

/** Everything that needs the owner's hands right now; never empty for a blocked merchant. */
function attention(merchantId: string, terminals: Terminal[]): Overview['attention'] {
  const merchant = db.merchants.find((m) => m.id === merchantId)!;
  const offer = pendingOffer(merchantId);
  const count = (status: ProductStatus) => terminals.filter((t) => overall(t) === status).length;
  const items: Overview['attention'] = [
    { kind: 'blocked', count: merchant.status === 'blocked' ? 1 : 0 },
    { kind: 'terminalErrors', count: count('error') },
    { kind: 'suspended', count: count('suspended') },
    { kind: 'offer', count: offer ? 1 : 0 },
    {
      kind: 'unpublishedBranches',
      count:
        merchant.status === 'blocked'
          ? 0
          : liveBranchesOf(merchantId).filter((b) => b.publication.state === 'unpublished').length,
    },
    { kind: 'newTerminals', count: db.newTerminals.filter((t) => t.merchantId === merchantId).length },
  ];
  return items.filter((i) => i.count > 0);
}

function overview(merchantId: string): Overview {
  const terminals = terminalsOf(merchantId).map(terminalView);
  const count = (status: string) => terminals.filter((t) => overall(t) === status).length;
  return {
    terminals: {
      total: terminals.length,
      active: count('active'),
      error: count('error'),
      rejected: count('rejected'),
      suspended: count('suspended'),
    },
    branches: liveBranchesOf(merchantId).length,
    newTerminals: db.newTerminals.filter((t) => t.merchantId === merchantId).length,
    products: { uzcard: aggregate(terminals, 'uzcard'), islamic: aggregate(terminals, 'islamic') },
    attention: attention(merchantId, terminals),
    checklist: checklist(merchantId, terminals),
  };
}

const percentChange = (now: number, before: number) =>
  before ? Math.round(((now - before) / before) * 100) : null;
const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
const sum = (ops: StoredOperation[]) => ops.reduce((total, op) => total + op.amount, 0);

function metrics(current: StoredOperation[], previous: StoredOperation[]): Dashboard['kpis'] {
  const avg = (ops: StoredOperation[]) => (ops.length ? sum(ops) / ops.length : 0);
  const qr = (ops: StoredOperation[]) => share(ops.filter((op) => op.channel === 'qr').length, ops.length);
  const metric = (value: number, delta: number | null): Metric => ({ value, delta });
  return {
    turnover: metric(sum(current), percentChange(sum(current), sum(previous))),
    count: metric(current.length, percentChange(current.length, previous.length)),
    average: metric(avg(current), percentChange(avg(current), avg(previous))),
    qrShare: metric(qr(current), previous.length ? qr(current) - qr(previous) : null),
  };
}

function series(ops: StoredOperation[], asOf: dayjs.Dayjs, period: number): Dashboard['series'] {
  const step = period === 90 ? 7 : 1;
  const buckets = Math.ceil(period / step);
  return Array.from({ length: buckets }, (_, i) => {
    const to = asOf.subtract(i * step, 'day').endOf('day');
    const from = to.subtract(step - 1, 'day').startOf('day');
    const inBucket = ops.filter((op) => !dayjs(op.at).isBefore(from) && !dayjs(op.at).isAfter(to));
    const byProduct = (p: ProductCode) => sum(inBucket.filter((op) => op.product === p));
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      uzcard: byProduct('uzcard'),
      islamic: byProduct('islamic'),
      count: inBucket.length,
    };
  }).reverse();
}

function dashboard(merchantId: string, ops: StoredOperation[], url: URL): Dashboard {
  const period = [7, 30, 90].includes(Number(url.searchParams.get('period')))
    ? Number(url.searchParams.get('period'))
    : 30;
  const product = url.searchParams.get('product');
  const asOf = dayjs(operationsStore.data.dataAsOf);
  const ok = ops.filter((op) => op.status === 'ok' && (!product || op.product === product));
  const within = (from: dayjs.Dayjs, to: dayjs.Dayjs) =>
    ok.filter((op) => dayjs(op.at).isAfter(from) && !dayjs(op.at).isAfter(to));
  const current = within(asOf.subtract(period, 'day'), asOf);
  const previous = within(asOf.subtract(period * 2, 'day'), asOf.subtract(period, 'day'));
  const total = sum(current);

  const byBranch = new Map<string | null, number>();
  current.forEach((op) => byBranch.set(op.branchId, (byBranch.get(op.branchId) ?? 0) + op.amount));
  const terms: InstallmentTerm[] = [3, 6, 12];

  return {
    dataAsOf: asOf.toISOString(),
    granularity: period === 90 ? 'week' : 'day',
    kpis: metrics(current, previous),
    series: series(current, asOf, period),
    branches: [...byBranch.entries()]
      .map(([branchId, amount]) => ({
        branchId,
        label: db.branches.find((b) => b.id === branchId && b.merchantId === merchantId)?.shortName ?? '—',
        amount,
        share: share(amount, total),
      }))
      .sort((a, b) => b.amount - a.amount),
    terms: terms.map((term) => ({
      term,
      share: share(current.filter((op) => op.term === term).length, current.length),
    })),
    recent: ops.slice(0, 5).map(withLabel),
  };
}

export const homeHandlers = [
  merchantRoute('get', '/overview', null, ({ merchant }) => HttpResponse.json(overview(merchant.id))),

  merchantRoute('get', '/dashboard', { permission: 'ops' }, ({ request, merchant, member }) => {
    if (OPS_DOWN.has(merchant.id)) return opsUnavailable(request);
    return HttpResponse.json(
      dashboard(merchant.id, visibleOperations(merchant.id, member), new URL(request.url)),
    );
  }),
];
