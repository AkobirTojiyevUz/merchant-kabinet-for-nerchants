import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { ChecklistItem, Dashboard, Metric, Overview, ProductAggregate } from '@/features/home/types';
import type { InstallmentTerm, ProductCode, ProductStatus } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';
import { branchView, db, merchantRoute, signatureState, terminalsOf, terminalView } from '../core/db';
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

function checklist(merchantId: string, terminals: Terminal[]): ChecklistItem[] {
  const merchant = db.merchants.find((m) => m.id === merchantId)!;
  const branches = db.branches.filter((b) => b.merchantId === merchantId && !b.archived).map(branchView);
  const errors = terminals.filter((t) => overall(t) === 'error').length;
  const active = terminals.filter((t) => overall(t) === 'active').length;
  const platform = signatureState(merchantId, 'of-platform-1.0');
  const firstSale = operationsStore.data.operations
    .filter((op) => op.merchantId === merchantId && op.status === 'ok')
    .reduce<string | null>((first, op) => (!first || op.at < first ? op.at : first), null);
  const cashierRoles = db.roles
    .filter((r) => r.merchantId === merchantId && r.system === 'cashier')
    .map((r) => r.id);

  return [
    { step: 'offers', done: platform.state === 'signed', params: { date: platform.signedAt ?? '' } },
    {
      step: 'terminals',
      done: terminals.length > 0 && errors === 0,
      params: { active: String(active), total: String(terminals.length), error: String(errors) },
    },
    {
      step: 'branches',
      done:
        branches.length > 0 &&
        !terminals.some((t) => !t.branchId) &&
        branches.every((b) => !!b.hours.weekdays),
      params: {
        visible: String(branches.filter((b) => b.publication.state === 'visible').length),
        total: String(branches.length),
      },
    },
    { step: 'firstSale', done: !!firstSale, params: { date: firstSale ?? '' } },
    { step: 'logo', done: merchant.logo.status === 'ok', params: { status: merchant.logo.status } },
    {
      step: 'cashiers',
      done: db.members.some(
        (m) => m.merchantId === merchantId && m.status === 'active' && cashierRoles.includes(m.roleId),
      ),
      params: {},
    },
    { step: 'materials', done: false, params: {} },
  ];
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
    branches: db.branches.filter((b) => b.merchantId === merchantId && !b.archived).length,
    newTerminals: db.newTerminals.filter((t) => t.merchantId === merchantId).length,
    products: { uzcard: aggregate(terminals, 'uzcard'), islamic: aggregate(terminals, 'islamic') },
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
    recent: ops.slice(0, 3).map(withLabel),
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
