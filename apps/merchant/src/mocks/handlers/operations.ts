import { createStore, fail, paginate, say } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { Operation, OperationsPage, OperationStatus } from '@/features/operations/types';
import type { InstallmentTerm, ProductCode } from '@/shared/types/domain';
import { db, inScope, merchantRoute, terminalsOf } from '../core/db';
import type { MemberRecord } from '../core/seed';

export type StoredOperation = Omit<Operation, 'branchLabel'> & { merchantId: string };

function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Processing hands over the previous day's operations every morning at 06:00. */
function dataAsOf() {
  const today = dayjs().startOf('day').add(6, 'hour');
  return (dayjs().isBefore(today) ? today.subtract(1, 'day') : today).toISOString();
}

const HISTORY_DAYS = 120;
/** Average sales per live terminal per day; weekends are busier in electronics and furniture. */
const PER_TERMINAL_DAILY = 0.7;
const WEEKDAY_FACTOR = [1.3, 0.85, 0.9, 0.95, 1, 1.15, 1.45]; // Sunday … Saturday
/** Shop hours with lunch and after-work peaks. */
const HOURS = [9, 10, 10, 11, 11, 12, 12, 13, 13, 13, 14, 14, 15, 16, 16, 17, 17, 18, 18, 18, 19, 19, 19, 20];
/** Typical shelf prices; the middle of the list is weighted heavier when picked. */
const PRICES = [
  349_000, 499_000, 649_000, 899_000, 1_290_000, 1_590_000, 1_990_000, 2_490_000, 2_990_000, 3_490_000,
  4_290_000, 5_490_000, 6_990_000, 8_490_000, 9_990_000, 12_490_000, 15_990_000, 19_990_000, 24_900_000,
];

/** Day (counted back from the data date) on which a product went live on a terminal. */
const liveSinceDays = (updatedAt: string | undefined, asOf: dayjs.Dayjs) =>
  updatedAt ? asOf.diff(dayjs(updatedAt), 'day') : -1;

function seedOperations() {
  const rand = prng(301234567);
  const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  /** Triangular pick: favours mid-range prices like real baskets do. */
  const price = () => PRICES[Math.floor(((rand() + rand()) / 2) * PRICES.length)];
  const asOf = dayjs(dataAsOf());
  const operations: StoredOperation[] = [];

  for (const merchant of db.merchants) {
    const terminals = terminalsOf(merchant.id).filter((t) => t.products.uzcard?.status === 'active');
    if (!terminals.length) continue;

    for (let day = 1; day <= HISTORY_DAYS; day++) {
      const date = asOf.subtract(day, 'day');
      const open = terminals.filter((t) => liveSinceDays(t.products.uzcard?.updatedAt, asOf) >= day);
      const expected = open.length * PER_TERMINAL_DAILY * WEEKDAY_FACTOR[date.day()];
      const count = Math.floor(expected + rand() * 1.6 - 0.3);

      for (let i = 0; i < count; i++) {
        const terminal = pick(open);
        const islamic = terminal.products.islamic;
        const islamicOpen = islamic?.status === 'active' && liveSinceDays(islamic.updatedAt, asOf) >= day;
        const product: ProductCode = islamicOpen && rand() < 0.25 ? 'islamic' : 'uzcard';
        const channel = product === 'uzcard' && rand() < 0.4 ? 'qr' : 'card';
        const terms: InstallmentTerm[] =
          product === 'islamic'
            ? (islamic?.conditions.map((c) => c.term) ?? [3])
            : channel === 'qr'
              ? [3, 6, 6, 12]
              : [3];
        const roll = rand();
        const status: OperationStatus = roll < 0.93 ? 'ok' : roll < 0.98 ? 'refund' : 'cancel';
        const at = date
          .hour(pick(HOURS))
          .minute(Math.floor(rand() * 60))
          .second(Math.floor(rand() * 60));

        operations.push({
          id: `op${merchant.id}-${day}-${i}`,
          merchantId: merchant.id,
          at: at.toISOString(),
          branchId: terminal.branchId,
          tid: terminal.tid,
          rrn: String(433500000000 + Math.floor(rand() * 9_999_999)).padStart(12, '0'),
          amount: price(),
          product,
          channel,
          term: pick(terms),
          status,
          card: `${rand() < 0.55 ? '8600' : '9860'} •••• ${String(Math.floor(rand() * 10_000)).padStart(4, '0')}`,
        });
      }
    }
  }
  return { operations: operations.sort((a, b) => b.at.localeCompare(a.at)), dataAsOf: asOf.toISOString() };
}

export const operationsStore = createStore('uzcard-merchant.mock-operations.v2', seedOperations);

/** The operations service of entity `e3` is "down" to show the degraded state. */
export const OPS_DOWN = new Set(['e3']);

export const opsUnavailable = (request: Request) =>
  fail(
    503,
    'ops_unavailable',
    say(request, { ru: 'Операции временно не загружаются', uz: 'Operatsiyalar vaqtincha yuklanmayapti' }),
  );

const branchLabel = (id: string | null) => db.branches.find((b) => b.id === id)?.shortName ?? null;

export const withLabel = ({ merchantId: _m, ...op }: StoredOperation): Operation => ({
  ...op,
  branchLabel: branchLabel(op.branchId),
});

export const visibleOperations = (merchantId: string, member: MemberRecord) =>
  operationsStore.data.operations.filter(
    (op) => op.merchantId === merchantId && inScope(member, op.branchId),
  );

function periodRange(url: URL): [dayjs.Dayjs, dayjs.Dayjs] {
  const asOf = dayjs(operationsStore.data.dataAsOf);
  const period = url.searchParams.get('period') ?? '30';
  if (period === 'today') return [asOf.startOf('day'), asOf.endOf('day')];
  if (period === 'custom') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    return [from ? dayjs(from).startOf('day') : asOf.subtract(30, 'day'), to ? dayjs(to).endOf('day') : asOf];
  }
  return [asOf.subtract(Number(period) || 30, 'day'), asOf];
}

function filterOperations(merchantId: string, member: MemberRecord, url: URL) {
  const [from, to] = periodRange(url);
  const q = (key: string) => url.searchParams.get(key) || null;
  const rrn = q('rrn')?.replace(/\D/g, '');
  return visibleOperations(merchantId, member).filter(
    (op) =>
      !dayjs(op.at).isBefore(from) &&
      !dayjs(op.at).isAfter(to) &&
      (!q('branchId') || op.branchId === q('branchId')) &&
      (!q('tid') || op.tid === q('tid')) &&
      (!q('product') || op.product === q('product')) &&
      (!q('status') || op.status === q('status')) &&
      (!rrn || op.rrn.includes(rrn)),
  );
}

/** Lets Excel detect UTF-8. */
const BOM = String.fromCharCode(0xfeff);

const CSV_LABELS = {
  header: {
    ru: [
      'Дата',
      'Филиал',
      'Терминал',
      'RRN',
      'Сумма, сум',
      'Продукт',
      'Канал',
      'Срок, мес.',
      'Статус',
      'Карта',
    ],
    uz: [
      'Sana',
      'Filial',
      'Terminal',
      'RRN',
      'Summa, so‘m',
      'Mahsulot',
      'Kanal',
      'Muddat, oy',
      'Holat',
      'Karta',
    ],
  },
  product: {
    uzcard: { ru: 'Рассрочка UZCARD', uz: 'UZCARD muddatli to‘lov' },
    islamic: { ru: 'Исламская рассрочка', uz: 'Islomiy muddatli to‘lov' },
  },
  channel: { card: { ru: 'Карта на кассе', uz: 'Kassada karta' }, qr: { ru: 'QR', uz: 'QR' } },
  status: {
    ok: { ru: 'Успешно', uz: 'Muvaffaqiyatli' },
    refund: { ru: 'Возврат', uz: 'Qaytarilgan' },
    cancel: { ru: 'Отменена', uz: 'Bekor qilingan' },
  },
} as const;

function toCsv(request: Request, rows: Operation[]) {
  const lang = request.headers.get('Accept-Language')?.startsWith('uz') ? 'uz' : 'ru';
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = rows.map((op) =>
    [
      dayjs(op.at).format('DD.MM.YYYY HH:mm'),
      op.branchLabel ?? '',
      op.tid,
      op.rrn,
      op.amount,
      CSV_LABELS.product[op.product][lang],
      CSV_LABELS.channel[op.channel][lang],
      op.term,
      CSV_LABELS.status[op.status][lang],
      op.card,
    ]
      .map(cell)
      .join(';'),
  );
  return BOM + [CSV_LABELS.header[lang].map(cell).join(';'), ...lines].join('\r\n');
}

export const operationsHandlers = [
  merchantRoute('get', '/operations', { permission: 'ops' }, ({ request, merchant, member }) => {
    if (OPS_DOWN.has(merchant.id)) return opsUnavailable(request);
    const url = new URL(request.url);
    const rows = filterOperations(merchant.id, member, url);
    const ok = rows.filter((op) => op.status === 'ok');
    const page = paginate(rows, url);

    const body: OperationsPage = {
      ...page,
      items: page.items.map(withLabel),
      dataAsOf: operationsStore.data.dataAsOf,
      totals: { count: ok.length, amount: ok.reduce((sum, op) => sum + op.amount, 0) },
      facets: {
        branches: db.branches
          .filter((b) => b.merchantId === merchant.id && !b.archived && inScope(member, b.id))
          .map((b) => ({ id: b.id, label: b.shortName })),
        terminals: terminalsOf(merchant.id)
          .filter((t) => inScope(member, t.branchId))
          .map((t) => ({ tid: t.tid, branchId: t.branchId })),
      },
    };
    return HttpResponse.json(body);
  }),

  merchantRoute('get', '/operations/export', { permission: 'export' }, ({ request, merchant, member }) => {
    if (OPS_DOWN.has(merchant.id)) return opsUnavailable(request);
    const rows = filterOperations(merchant.id, member, new URL(request.url)).map(withLabel);
    return new HttpResponse(toCsv(request, rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="operations-${dayjs().format('YYYYMMDD')}.csv"`,
      },
    });
  }),
];
