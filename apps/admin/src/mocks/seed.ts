import dayjs from 'dayjs';
import type { Approval } from '@/features/approvals/types';
import { merchantCategoryCatalog } from '@uzcard/mock-kit';
import type { MccEntry, NotificationTemplate, OfferVersion, Product } from '@/features/dictionaries/types';
import type { FunnelStageCode, StuckReason } from '@/features/funnel/types';
import type {
  ChannelBinding,
  MerchantDetails,
  MerchantOffer,
  ReassignPayload,
  Terminal,
  TerminalReason,
  TerminalStatus,
} from '@/features/merchants/types';
import type { ModerationCard } from '@/features/moderation/types';
import type { ReconMismatch, TerminalError, WhitelistState } from '@/features/monitoring/types';
import type { Agent, Bank } from '@/features/partners/types';
import type { AuditAction, AuditEntry, StaffMember } from '@/features/staff/types';
import {
  REGIONS,
  type Channel,
  type OfferDocument,
  type ProductCode,
  type Region,
  type StaffRef,
} from '@/shared/types/domain';

/* ───────────── deterministic randomness ───────────── */

function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const rand = prng(20261201);
const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const chance = (p: number) => rand() < p;
const pad = (n: number, width: number) => String(n).padStart(width, '0');
const ago = (amount: number, unit: dayjs.ManipulateType) => dayjs().subtract(amount, unit).toISOString();
const later = (amount: number, unit: dayjs.ManipulateType) => dayjs().add(amount, unit).toISOString();

function shuffled<T>(list: readonly T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ───────────── records ───────────── */

export type StaffRecord = StaffMember & { password: string };

export type ApprovalRecord = Approval & {
  payload:
    | { kind: 'merchant_block' | 'merchant_unblock'; merchantId: string }
    | { kind: 'channel_reassign'; merchantId: string; change: ReassignPayload }
    | { kind: 'whitelist_remove'; mismatchId: string }
    | { kind: 'offer_publish'; document: OfferDocument; version: OfferVersion };
};

/** One onboarding attempt; registrations that reach a signed offer become merchants. */
export interface PipelineEntry {
  id: string;
  merchantId: string | null;
  name: string;
  channel: Channel;
  ownerId: string | null;
  region: Region;
  startedAt: string;
  reached: FunnelStageCode;
  /** Hours spent reaching each stage from the previous one (index aligned with stages). */
  stageHours: (number | null)[];
  stuck: StuckReason | null;
}

export const FUNNEL_STAGES: FunnelStageCode[] = [
  'started',
  'link_opened',
  'offer_signed',
  'terminals_live',
  'first_sale',
];

export const DEMO_PASSWORD = 'Komron';

/* ───────────── people & partners ───────────── */

const staff: StaffRecord[] = (
  [
    ['s1', 'Юлдашев Р.', 'komron', 'admin', 3, 'hour', 'active'],
    ['s2', 'Саидова Н.', 'n.saidova', 'operations', 2, 'hour', 'active'],
    ['s3', 'Мирзаев Д.', 'd.mirzaev', 'moderator', 1, 'day', 'active'],
    ['s4', 'Ким О.', 'o.kim', 'support', 4, 'day', 'session_closed'],
    ['s5', 'Расулов Т.', 't.rasulov', 'operations', 26, 'minute', 'active'],
    ['s6', 'Абдурахманова Ф.', 'f.abdurakhmanova', 'operations', 5, 'hour', 'active'],
    ['s7', 'Сафаров И.', 'i.safarov', 'support', 40, 'minute', 'active'],
  ] as const
).map(([id, name, login, role, amount, unit, status]) => ({
  id,
  name,
  login,
  role,
  lastLoginAt: ago(amount, unit),
  status,
  password: DEMO_PASSWORD,
}));

const ref = (id: string): StaffRef => {
  const member = staff.find((s) => s.id === id)!;
  return { id: member.id, name: member.name };
};

const agents: Agent[] = (
  [
    ['ag1', 'Тошматов Азиз', '998905554433', 'tashkent', 'Юлдашев Р.', 'active'],
    ['ag2', 'Абдуллаева Нилуфар', '998913002010', 'samarkand', 'Юлдашев Р.', 'active'],
    ['ag3', 'Каримова Лола', '998935117788', 'tashkent', 'Юлдашев Р.', 'active'],
    ['ag4', 'Хасанов Бобур', '998977401122', 'fergana', 'Расулов Т.', 'active'],
    ['ag5', 'Эргашев Санжар', '998946120033', 'bukhara', 'Расулов Т.', 'active'],
    ['ag6', 'Мамадалиева Шахноза', '998991237744', 'andijan', 'Расулов Т.', 'active'],
    ['ag7', 'Пулатов Жахонгир', '998937771290', 'namangan', null, 'blocked'],
  ] as const
).map(([id, name, phone, region, lead, status]) => ({ id, name, phone, region, lead, merchants: 0, status }));

const banks: Bank[] = (
  [
    ['bk1', 'Ипотека банк', 12, 'Исмоилова Е.', '998712003040', 'active'],
    ['bk2', 'Капиталбанк', 8, 'Назаров Ш.', '998712005060', 'active'],
    ['bk3', 'Асака банк', 10, 'Тураев Б.', '998712009090', 'active'],
    ['bk4', 'Агробанк', 14, 'Холматова Д.', '998712301122', 'active'],
    ['bk5', 'Хамкорбанк', 9, null, '998732441010', 'invited'],
  ] as const
).map(([id, name, branches, adminName, phone, status]) => ({
  id,
  name,
  branches,
  admin: { name: adminName, phone },
  merchants: 0,
  status,
  openRequests: 0,
}));

const activeAgents = agents.filter((a) => a.status === 'active');
const activeBanks = banks.filter((b) => b.status === 'active');

/* ───────────── catalogue ───────────── */

/** Trade-name endings of generated merchants and the subcategory each one implies. */
const SUFFIX_CATEGORY: [suffix: string, subcategory: string][] = [
  ['Electronics', 'electronics.electronics'],
  ['Phone', 'electronics.mobile_phones'],
  ['Digital', 'electronics.computers_and_software'],
  ['Textile', 'apparel.clothing'],
  ['Shoes', 'apparel.shoes'],
  ['Style', 'apparel.bags_and_accessories'],
  ['Mebel', 'home_and_garden.furniture'],
  ['Home', 'home_and_garden.home_goods'],
  ['Market', 'groceries.supermarkets'],
  ['Food', 'fast_food.fast_food'],
  ['Beauty', 'health_and_beauty.beauty_salons'],
  ['Optika', 'health_and_beauty.optics'],
  ['Avto', 'auto_and_transport.auto_parts'],
  ['Farm', 'health_and_beauty.pharmacies'],
  ['Sport', 'entertainment_and_sport.sporting_goods'],
  ['Stroy', 'home_and_garden.building_materials'],
  ['Kids', 'apparel.baby_goods'],
];

const categoryOf = (tradeName: string) =>
  SUFFIX_CATEGORY.find(([suffix]) => tradeName.endsWith(suffix))?.[1] ?? 'electronics.electronics';

const PREFIXES = [
  'Baraka',
  'Nur',
  'Oltin',
  'Yulduz',
  'Zamon',
  'Imkon',
  'Sharq',
  'Ipak',
  'Grand',
  'Smart',
  'Mega',
  'Orient',
  'Navro‘z',
  'Bahor',
  'Shodlik',
  'Saodat',
];
const SUFFIXES = SUFFIX_CATEGORY.map(([suffix]) => suffix);

const TRADE_NAMES = [
  'Пример Савдо',
  ...shuffled(PREFIXES.flatMap((p) => SUFFIXES.map((s) => `${p} ${s}`))).slice(0, 119),
];

const LEGAL_FORMS = ['ООО', 'ООО', 'ЧП', 'ИП', 'СП'] as const;
const DIRECTORS = [
  'Каримов А. Б.',
  'Юсупов Ш. Р.',
  'Рахимова Н. А.',
  'Турсунов Б. К.',
  'Алиева М. С.',
  'Хайдаров Ж. Т.',
  'Норматов У. Ф.',
  'Исмаилова Г. Р.',
  'Абдуллаев С. М.',
  'Ташпулатова Д. И.',
  'Зиядуллаев Ф. Х.',
  'Мухамедова Л. Ш.',
  'Ахмедов Р. О.',
  'Сайфуллаева Н. Б.',
  'Рустамов Э. А.',
  'Кодиров Б. Ж.',
];
const OPERATORS = ['90', '91', '93', '94', '97', '99', '88', '33'];

/** Tashkent is weighted ×3 — most merchants are there. */
const WEIGHTED_REGIONS: Region[] = ['tashkent', 'tashkent', ...REGIONS];

/* ───────────── onboarding pipeline → merchants ───────────── */

const CONVERSION: Record<FunnelStageCode, number> = {
  started: 1,
  link_opened: 0.84,
  offer_signed: 0.72,
  terminals_live: 0.97,
  first_sale: 0.74,
};
const STAGE_HOURS: Record<FunnelStageCode, [number, number] | null> = {
  started: null,
  link_opened: [1, 20],
  offer_signed: [4, 60],
  terminals_live: [0, 1],
  first_sale: [10, 140],
};

function channelFor(index: number): { channel: Channel; ownerId: string | null } {
  if (index === 0) return { channel: 'agent', ownerId: 'ag1' };
  const roll = rand();
  if (roll < 0.42) return { channel: 'agent', ownerId: pick(activeAgents).id };
  if (roll < 0.68) return { channel: 'bank', ownerId: pick(activeBanks).id };
  if (roll < 0.9) return { channel: 'self', ownerId: null };
  return { channel: 'landing', ownerId: null };
}

function buildPipeline(): PipelineEntry[] {
  return TRADE_NAMES.map((name, index) => {
    const { channel, ownerId } = channelFor(index);
    const agentRegion = agents.find((a) => a.id === ownerId)?.region;
    // newer cohorts are bigger: the platform is ramping up
    const daysAgo = index === 0 ? 120 : Math.floor(Math.pow(rand(), 1.6) * 175) + 1;
    let reached: FunnelStageCode = 'started';
    const stageHours: (number | null)[] = [null];
    for (const stage of FUNNEL_STAGES.slice(1)) {
      const window = STAGE_HOURS[stage]!;
      const elapsed = stageHours.reduce<number>((sum, h) => sum + (h ?? 0), 0);
      const fits = elapsed + window[0] <= daysAgo * 24;
      if (!fits || (index !== 0 && !chance(CONVERSION[stage]))) break;
      stageHours.push(int(window[0], window[1]));
      reached = stage;
    }
    const stuckDays = daysAgo;
    const stuck: StuckReason | null =
      reached === 'first_sale' || stuckDays < 3 || stuckDays > 45
        ? null
        : reached === 'terminals_live'
          ? 'no_first_sale'
          : reached === 'link_opened'
            ? pick(['key_not_found', 'certificate_expired'] as const)
            : null;

    return {
      id: `p${index + 1}`,
      merchantId: null,
      name,
      channel,
      ownerId,
      region: index === 0 ? 'tashkent' : (agentRegion ?? pick(WEIGHTED_REGIONS)),
      startedAt: ago(daysAgo, 'day'),
      reached,
      stageHours,
      stuck,
    };
  });
}

const pipeline = buildPipeline();
const reachedIndex = (entry: PipelineEntry) => FUNNEL_STAGES.indexOf(entry.reached);

const UZCARD_V11_FROM = dayjs().subtract(21, 'day');
const UZCARD_V11_DEADLINE = later(9, 'day');

function bindingFor(entry: PipelineEntry, since: string): ChannelBinding {
  const owner = [...agents, ...banks].find((o) => o.id === entry.ownerId);
  return { channel: entry.channel, owner: owner && { id: owner.id, name: owner.name }, since };
}

const FIXED_TERMINALS: Terminal[] = [
  ['10000101', 'active'],
  ['10000102', 'active'],
  ['10000201', 'active'],
  ['10000202', 'active'],
  ['10000301', 'active'],
  ['10000302', 'active'],
].map(([tid, status]) => ({ tid, mid: '900012345', product: 'uzcard', status: status as TerminalStatus }));

function terminalsFor(index: number, products: ProductCode[], live: boolean): Terminal[] {
  if (index === 0) return FIXED_TERMINALS.map((t) => ({ ...t }));
  const mid = String(900_100_000 + index * 137);
  return Array.from({ length: int(1, 7) }, (_, i) => ({
    tid: `2${pad(index, 3)}${pad(i + 1, 4)}`,
    mid,
    product: products.includes('islamic') && i % 3 === 2 ? 'islamic' : 'uzcard',
    status: !live || chance(0.05) ? 'pending' : 'active',
  }));
}

function offersFor(registeredAt: string, islamic: boolean): MerchantOffer[] {
  const offers: MerchantOffer[] = [
    { document: 'platform', version: '1.0', signedAt: registeredAt, signDeadline: null },
  ];
  if (dayjs(registeredAt).isBefore(UZCARD_V11_FROM)) {
    offers.push({ document: 'uzcard', version: '1.0', signedAt: registeredAt, signDeadline: null });
    const signedNew = chance(0.72);
    offers.push({
      document: 'uzcard',
      version: '1.1',
      signedAt: signedNew ? dayjs(UZCARD_V11_FROM).add(int(1, 18), 'day').toISOString() : null,
      signDeadline: signedNew ? null : UZCARD_V11_DEADLINE,
    });
  } else {
    offers.push({ document: 'uzcard', version: '1.1', signedAt: registeredAt, signDeadline: null });
  }
  if (islamic)
    offers.push({ document: 'islamic', version: '1.0', signedAt: registeredAt, signDeadline: null });
  return offers;
}

function buildMerchant(entry: PipelineEntry, index: number): MerchantDetails {
  const hoursToSign = entry.stageHours.slice(0, 3).reduce<number>((sum, h) => sum + (h ?? 0), 0);
  const registeredAt = dayjs(entry.startedAt).add(hoursToSign, 'hour').toISOString();
  const islamic = index !== 0 && chance(0.2);
  const products: ProductCode[] = islamic ? ['uzcard', 'islamic'] : ['uzcard'];
  const terminalList = terminalsFor(index, products, reachedIndex(entry) >= 3);
  const binding = bindingFor(entry, registeredAt);
  const offers = offersFor(registeredAt, islamic);
  const operator = pick(OPERATORS);
  const legalForm = index === 0 ? 'ООО' : pick(LEGAL_FORMS);

  return {
    id: `m${index + 1}`,
    name: `${legalForm} «${entry.name}»`,
    inn: String(index === 0 ? 301_234_567 : 302_000_000 + index * 104_729 + int(0, 99)),
    region: entry.region,
    category: categoryOf(entry.name),
    status: 'active',
    binding,
    products,
    terminals: { total: 0, active: 0, pending: 0, error: 0, rejected: 0 },
    unsignedOffers: offers.filter((o) => !o.signedAt).length,
    director: index === 0 ? 'Каримов А. Б.' : pick(DIRECTORS),
    phone: index === 0 ? '998901234567' : `998${operator}${pad(int(1_000_000, 9_999_999), 7)}`,
    registeredAt,
    offers,
    terminalList,
    channelHistory: [{ at: registeredAt, binding, by: binding.owner?.name ?? 'system' }],
    pendingApproval: null,
  };
}

const merchants: MerchantDetails[] = [];
for (const entry of pipeline.filter((e) => reachedIndex(e) >= FUNNEL_STAGES.indexOf('offer_signed'))) {
  const merchant = buildMerchant(entry, merchants.length);
  entry.merchantId = merchant.id;
  merchants.push(merchant);
}
const byId = (id: string) => merchants.find((m) => m.id === id)!;
const merchantsWhere = (predicate: (m: MerchantDetails) => boolean) => merchants.filter(predicate);

/* ───────────── terminal incidents ───────────── */

function setTerminal(merchant: MerchantDetails, index: number, patch: Partial<Terminal>) {
  const terminal = merchant.terminalList[Math.max(0, Math.min(index, merchant.terminalList.length - 1))];
  Object.assign(terminal, patch);
  return terminal;
}

/** The fixed demo merchant mirrors the merchant-cabinet fixture: one timeout, one MCC refusal. */
setTerminal(byId('m1'), 5, { status: 'rejected', reason: 'mcc_stoplist', reasonParams: { mcc: '7995' } });

const hasIslamic = (m: MerchantDetails) => m.terminalList.some((t) => t.product === 'islamic');
const errorCandidates = shuffled(merchantsWhere((m) => m.id !== 'm1' && m.terminalList.length > 1));

/** A realistic mix: the product API outage hits Islamic terminals, the rest fail in processing. */
const ERROR_PLAN: [MerchantDetails, TerminalReason][] = [
  [byId('m1'), 'whitelist_timeout'],
  ...errorCandidates
    .filter(hasIslamic)
    .slice(0, 3)
    .map((m) => [m, 'product_api_down'] as [MerchantDetails, TerminalReason]),
  ...errorCandidates
    .filter((m) => !hasIslamic(m))
    .slice(0, 4)
    .map((m, i) => [m, i % 2 ? 'mid_closed' : 'whitelist_timeout'] as [MerchantDetails, TerminalReason]),
];

const terminalErrors: TerminalError[] = ERROR_PLAN.map(([merchant, reason], i) => {
  const islamicTerminal = merchant.terminalList.findIndex((t) => t.product === 'islamic');
  const position = merchant.id === 'm1' ? 3 : reason === 'product_api_down' ? islamicTerminal : 0;
  const terminal = setTerminal(merchant, position, { status: 'error', reason });
  return {
    tid: terminal.tid,
    mid: terminal.mid,
    merchantId: merchant.id,
    merchantName: merchant.name,
    product: terminal.product,
    reason,
    since: ago(int(2, 140), 'hour'),
    comment: i === 2 ? 'Связались с банком-эквайером, ждём ответ' : null,
  };
});

for (const [merchant, mcc] of shuffled(merchantsWhere((m) => m.terminalList.length > 2 && m.id !== 'm1'))
  .slice(0, 3)
  .map((m, i) => [m, ['7995', '5993', '6051'][i]] as const)) {
  setTerminal(merchant, merchant.terminalList.length - 1, {
    status: 'rejected',
    reason: 'mcc_stoplist',
    reasonParams: { mcc },
  });
}

/* blocked merchants: their non-rejected terminals are suspended */
const blocked = shuffled(
  merchantsWhere((m) => m.id !== 'm1' && !terminalErrors.some((e) => e.merchantId === m.id)),
).slice(0, 3);
for (const merchant of blocked) {
  merchant.status = 'blocked';
  merchant.terminalList = merchant.terminalList.map((t) =>
    t.status === 'rejected' ? t : { ...t, status: 'suspended', reason: 'merchant_blocked' },
  );
}

/** List-row counters; the API recomputes them after every terminal change. */
export function terminalCounts(list: Terminal[]): MerchantDetails['terminals'] {
  const count = (status: TerminalStatus) => list.filter((t) => t.status === status).length;
  return {
    total: list.length,
    active: count('active'),
    pending: count('pending'),
    error: count('error'),
    rejected: count('rejected'),
  };
}

for (const merchant of merchants) merchant.terminals = terminalCounts(merchant.terminalList);

const reconciliation: ReconMismatch[] = shuffled(
  merchantsWhere((m) => m.status === 'active' && m.terminalList.some((t) => t.status === 'active')),
)
  .slice(0, 5)
  .map((merchant, i) => {
    const terminal =
      merchant.id === 'm1'
        ? merchant.terminalList[4]
        : merchant.terminalList.find((t) => t.status === 'active')!;
    const oursActive = i % 2 === 0;
    return {
      id: `r${i + 1}`,
      tid: terminal.tid,
      merchantId: merchant.id,
      merchantName: merchant.name,
      ours: oursActive ? 'active' : 'disabled',
      processing: oursActive ? 'absent' : 'listed',
    };
  });

const whitelist: WhitelistState = { enabled: true, rateLimitPerMinute: 120, currentRate: 14 };

/* ───────────── offers & dictionaries ───────────── */

const signedCount = (document: OfferDocument, version: string) =>
  merchants.filter((m) =>
    m.offers.some((o) => o.document === document && o.version === version && o.signedAt),
  ).length;
const unsignedCount = (document: OfferDocument, version: string) =>
  merchants.filter((m) =>
    m.offers.some((o) => o.document === document && o.version === version && !o.signedAt),
  ).length;

const offerVersions: OfferVersion[] = (
  [
    ['ov1', 'uzcard', '1.1', 21, UZCARD_V11_DEADLINE, 'signing'],
    ['ov2', 'uzcard', '1.0', 190, null, 'previous'],
    ['ov3', 'uzcard', '0.9', 260, null, 'previous'],
    ['ov4', 'platform', '1.0', 190, null, 'current'],
    ['ov5', 'platform', '0.9', 260, null, 'previous'],
    ['ov6', 'islamic', '1.0', 150, null, 'current'],
  ] as const
).map(([id, document, version, days, deadline, status]) => ({
  id,
  document,
  version,
  effectiveFrom: ago(days, 'day'),
  signDeadline: deadline,
  signed: status === 'previous' ? int(40, 120) : signedCount(document, version),
  unsigned: status === 'signing' ? unsignedCount(document, version) : null,
  status,
  fileName: `offer_${document}_v${version}.pdf`,
}));

const products: Product[] = [
  {
    code: 'uzcard',
    baseMonths: [3],
    extraMonths: [6, 12],
    ratePercent: 6,
    attachTo: 'terminal',
    offerVersion: '1.1',
    status: 'published',
  },
  {
    code: 'islamic',
    baseMonths: [3],
    extraMonths: [6, 12],
    ratePercent: null,
    attachTo: 'terminal',
    offerVersion: '1.0',
    status: 'published',
  },
];

const mcc: MccEntry[] = (
  [
    ['7995', 'Азартные игры, ставки', 260],
    ['5993', 'Табачные изделия', 260],
    ['6051', 'Криптовалюта, квази-кэш', 260],
    ['4829', 'Денежные переводы', 190],
    ['6211', 'Брокерские услуги, ценные бумаги', 120],
    ['5921', 'Алкогольные напитки', 120],
    ['7273', 'Службы знакомств', 45],
  ] as const
).map(([code, description, days]) => ({ code, description, addedAt: ago(days, 'day') }));

const categories = merchantCategoryCatalog();

const templates: NotificationTemplate[] = [
  {
    event: 'terminal_connect_failed',
    text: {
      ru: 'Терминал {tid}: не удалось подключить рассрочку. Нажмите «Повторить» в кабинете.',
      uz: '{tid} terminali: muddatli to‘lovni ulab bo‘lmadi. Kabinetda «Qayta urinish» tugmasini bosing.',
    },
    placeholders: ['tid'],
    updatedAt: ago(30, 'day'),
  },
  {
    event: 'offer_new_version',
    text: {
      ru: 'Опубликована новая версия оферты {document} v{version}. Подпишите до {deadline}.',
      uz: '{document} ofertasining yangi v{version} versiyasi e’lon qilindi. {deadline} gacha imzolang.',
    },
    placeholders: ['document', 'version', 'deadline'],
    updatedAt: ago(21, 'day'),
  },
  {
    event: 'offer_reminder',
    text: {
      ru: 'Осталось {days} дн., чтобы подписать оферту {document} v{version}. Иначе рассрочка будет приостановлена.',
      uz: '{document} v{version} ofertasini imzolash uchun {days} kun qoldi. Aks holda muddatli to‘lov to‘xtatiladi.',
    },
    placeholders: ['days', 'document', 'version'],
    updatedAt: ago(21, 'day'),
  },
  {
    event: 'terminal_live',
    text: {
      ru: 'Терминал {tid} принимает рассрочку. Покупатели уже могут ей пользоваться.',
      uz: '{tid} terminali muddatli to‘lovni qabul qilmoqda. Xaridorlar undan foydalanishi mumkin.',
    },
    placeholders: ['tid'],
    updatedAt: ago(45, 'day'),
  },
  {
    event: 'branch_unpublished',
    text: {
      ru: 'Филиал «{branch}» не опубликован: {reason}.',
      uz: '«{branch}» filiali e’lon qilinmadi: {reason}.',
    },
    placeholders: ['branch', 'reason'],
    updatedAt: ago(45, 'day'),
  },
  {
    event: 'merchant_blocked',
    text: {
      ru: 'Приём рассрочки приостановлен по заявке банка-эквайера. Кабинет и документы доступны.',
      uz: 'Ekvayer bank arizasiga ko‘ra muddatli to‘lov qabul qilish to‘xtatildi. Kabinet va hujjatlar ochiq.',
    },
    placeholders: [],
    updatedAt: ago(60, 'day'),
  },
];

/* ───────────── moderation ───────────── */

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '');
const tradeOf = (merchant: MerchantDetails) => merchant.name.replace(/^.*«|»$/g, '');

const moderation: ModerationCard[] = [
  byId('m1'),
  ...shuffled(merchants.filter((m) => m.id !== 'm1')).slice(0, 6),
].map((merchant, i) => {
  const trade = tradeOf(merchant);
  return {
    id: `mod${i + 1}`,
    merchantId: merchant.id,
    tradeName: trade,
    legalName: merchant.name,
    category: merchant.category,
    website: merchant.id === 'm1' ? 'primer-savdo.uz' : chance(0.6) ? `${slug(trade)}.uz` : null,
    logo: { url: null, format: pick(['PNG', 'PNG', 'SVG']), sizeKb: int(60, 900) },
    submittedAt: ago(30 + i * int(40, 300), 'minute'),
  };
});

/* ───────────── approvals (four-eyes) ───────────── */

const bankName = (merchant: MerchantDetails) =>
  merchant.binding.channel === 'bank'
    ? (merchant.binding.owner?.name ?? 'Ипотека банк')
    : pick(activeBanks).name;

let approvalSeq = 0;
function approval(
  creator: string,
  hoursAgo: number,
  draft: Omit<ApprovalRecord, 'id' | 'createdBy' | 'createdAt'>,
): ApprovalRecord {
  return { ...draft, id: `a${++approvalSeq}`, createdBy: ref(creator), createdAt: ago(hoursAgo, 'hour') };
}

const blockTargets = [
  byId('m1'),
  ...shuffled(merchantsWhere((m) => m.status === 'active' && m.id !== 'm1')).slice(0, 2),
];
const reassignTargets = shuffled(
  merchantsWhere((m) => m.status === 'active' && !blockTargets.includes(m)),
).slice(0, 2);

const approvals: ApprovalRecord[] = [
  ...blockTargets.map((merchant, i) =>
    approval(['s2', 's6', 's5'][i], [96, 30, 5][i], {
      kind: 'merchant_block',
      target: merchant.name,
      merchantId: merchant.id,
      reason: `Заявка банка-эквайера ${bankName(merchant)}`,
      payload: { kind: 'merchant_block', merchantId: merchant.id },
    }),
  ),
  approval('s5', 18, {
    kind: 'merchant_unblock',
    target: blocked[0].name,
    merchantId: blocked[0].id,
    reason: 'Банк-эквайер отозвал заявку на блокировку',
    payload: { kind: 'merchant_unblock', merchantId: blocked[0].id },
  }),
  ...reassignTargets.map((merchant, i) => {
    const agent = activeAgents.find((a) => a.id !== merchant.binding.owner?.id)!;
    return approval(['s6', 's2'][i], [50, 9][i], {
      kind: 'channel_reassign',
      target: `${merchant.name} → ${agent.name}`,
      merchantId: merchant.id,
      reason: ['Агент уволился', 'Ошибка закрепления · мерчант пришёл по ссылке агента'][i],
      payload: {
        kind: 'channel_reassign',
        merchantId: merchant.id,
        change: { channel: 'agent', ownerId: agent.id, reason: i ? 'binding_mistake' : 'agent_left' },
      },
    });
  }),
  ...reconciliation.slice(0, 2).map((mismatch, i) =>
    approval(['s2', 's6'][i], [3, 26][i], {
      kind: 'whitelist_remove',
      target: `TID ${mismatch.tid}`,
      reason: 'Расхождение сверки',
      payload: { kind: 'whitelist_remove', mismatchId: mismatch.id },
    }),
  ),
  ...(
    [
      ['platform', '1.1', 's1', 22, 'Новая редакция от юристов'],
      ['islamic', '1.1', 's1', 70, 'Уточнены условия для сроков 6 и 12 месяцев'],
    ] as const
  ).map(([document, version, creator, hours, reason], i) =>
    approval(creator, hours, {
      kind: 'offer_publish',
      target: `${{ platform: 'Оферта платформы', uzcard: 'Оферта «Рассрочка UZCARD»', islamic: 'Оферта «Исламская рассрочка»' }[document]} v${version}`,
      reason,
      payload: {
        kind: 'offer_publish',
        document,
        version: {
          id: `ov-pending-${i + 1}`,
          document,
          version,
          effectiveFrom: later(14, 'day'),
          signDeadline: later(44, 'day'),
          signed: 0,
          unsigned: null,
          status: 'signing',
          fileName: `offer_${document}_v${version}.pdf`,
        },
      },
    }),
  ),
];

/** The payload is server-internal; clients only see the public approval shape. */
export const strip = ({ payload: _payload, ...rest }: ApprovalRecord): Approval => rest;
for (const record of approvals) {
  if (record.merchantId) byId(record.merchantId).pendingApproval = strip(record);
}

/* partner counters derived from the data above */
for (const agent of agents)
  agent.merchants = merchants.filter((m) => m.binding.owner?.id === agent.id).length;
for (const bank of banks) {
  bank.merchants = merchants.filter((m) => m.binding.owner?.id === bank.id).length;
  bank.openRequests = approvals.filter(
    (a) => a.kind === 'merchant_block' && a.reason.endsWith(bank.name),
  ).length;
}

/* ───────────── audit log ───────────── */

const AUDIT_PLAN: [AuditAction, string[], () => string][] = [
  ['terminal_retry', ['s2', 's5', 's6', 's7', 's4'], () => `TID ${pick(merchants).terminalList[0].tid}`],
  ['card_approved', ['s3'], () => tradeOf(pick(merchants))],
  [
    'card_rejected',
    ['s3'],
    () => `${tradeOf(pick(merchants))} · ${pick(['Низкое качество', 'Чужой бренд'])}`,
  ],
  ['approval_confirmed', ['s1', 's2', 's5', 's6'], () => `Блокировка · ${pick(merchants).name}`],
  ['approval_rejected', ['s1', 's5'], () => `Смена канала · ${pick(merchants).name}`],
  ['leads_transferred', ['s1', 's5'], () => pick(agents).name],
  ['mcc_added', ['s1'], () => `MCC ${pick(mcc).code}`],
  [
    'template_updated',
    ['s1'],
    () => pick(['Терминал: ошибка подключения', 'Новая версия оферты', 'Напоминание о подписи']),
  ],
  ['agent_created', ['s1', 's5'], () => pick(agents).name],
  ['bank_created', ['s1'], () => 'Хамкорбанк'],
];

const audit: AuditEntry[] = [
  ...approvals.map((a) => ({
    id: `l-${a.id}`,
    at: a.createdAt,
    actor: a.createdBy,
    action: 'approval_requested' as const,
    target: a.target,
  })),
  ...Array.from({ length: 26 }, (_, i) => {
    const [action, actors, target] = AUDIT_PLAN[i % AUDIT_PLAN.length];
    return {
      id: `l${i + 1}`,
      at: ago(int(1, 20 * 24), 'hour'),
      actor: ref(pick(actors)),
      action,
      target: target(),
    };
  }),
  {
    id: 'l-wl',
    at: ago(9, 'day'),
    actor: ref('s2'),
    action: 'whitelist_paused' as const,
    target: 'Плановые работы процессинга',
  },
  {
    id: 'l-wl2',
    at: ago(9, 'day'),
    actor: ref('s2'),
    action: 'whitelist_resumed' as const,
    target: 'Плановые работы процессинга',
  },
].sort((a, b) => b.at.localeCompare(a.at));

export function createSeed() {
  return {
    staff,
    agents,
    banks,
    merchants,
    pipeline,
    terminalErrors,
    reconciliation,
    whitelist,
    offerVersions,
    products,
    mcc,
    categories,
    templates,
    moderation,
    approvals,
    audit,
  };
}

export type MockDb = ReturnType<typeof createSeed>;
