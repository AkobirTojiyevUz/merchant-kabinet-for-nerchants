import dayjs from 'dayjs';
import type { Approval } from '@/features/approvals/types';
import type {
  MccEntry,
  MerchantCategory,
  NotificationTemplate,
  OfferVersion,
  Product,
} from '@/features/dictionaries/types';
import type { StuckMerchant } from '@/features/funnel/types';
import type { MerchantDetails, ReassignPayload, Terminal, TerminalStatus } from '@/features/merchants/types';
import type { ModerationCard } from '@/features/moderation/types';
import type { ReconMismatch, TerminalError, WhitelistState } from '@/features/monitoring/types';
import type { Agent, Bank } from '@/features/partners/types';
import type { AuditEntry, StaffMember } from '@/features/staff/types';
import {
  REGIONS,
  type Channel,
  type OfferDocument,
  type ProductCode,
  type Region,
} from '@/shared/types/domain';

/** Deterministic PRNG so the demo looks the same on every reload. */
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
const ago = (amount: number, unit: dayjs.ManipulateType) => dayjs().subtract(amount, unit).toISOString();

export type StaffRecord = StaffMember & { password: string };

export type ApprovalRecord = Approval & {
  payload:
    | { kind: 'merchant_block' | 'merchant_unblock'; merchantId: string }
    | { kind: 'channel_reassign'; merchantId: string; change: ReassignPayload }
    | { kind: 'whitelist_remove'; mismatchId: string }
    | { kind: 'offer_publish'; document: OfferDocument; version: OfferVersion };
};

export const DEMO_PASSWORD = 'Uzcard-2026';

const staff: StaffRecord[] = [
  {
    id: 's1',
    name: 'Юлдашев Р.',
    login: 'r.yuldashev',
    role: 'admin',
    lastLoginAt: ago(3, 'hour'),
    status: 'active',
    password: DEMO_PASSWORD,
  },
  {
    id: 's2',
    name: 'Саидова Н.',
    login: 'n.saidova',
    role: 'operations',
    lastLoginAt: ago(2, 'hour'),
    status: 'active',
    password: DEMO_PASSWORD,
  },
  {
    id: 's3',
    name: 'Мирзаев Д.',
    login: 'd.mirzaev',
    role: 'moderator',
    lastLoginAt: ago(1, 'day'),
    status: 'active',
    password: DEMO_PASSWORD,
  },
  {
    id: 's4',
    name: 'Ким О.',
    login: 'o.kim',
    role: 'support',
    lastLoginAt: ago(4, 'day'),
    status: 'session_closed',
    password: DEMO_PASSWORD,
  },
  {
    id: 's5',
    name: 'Расулов Т.',
    login: 't.rasulov',
    role: 'operations',
    lastLoginAt: ago(26, 'minute'),
    status: 'active',
    password: DEMO_PASSWORD,
  },
];

const agents: Agent[] = [
  {
    id: 'ag1',
    name: 'Тошматов Азиз',
    phone: '998905554433',
    region: 'tashkent',
    lead: 'Юлдашев Р.',
    merchants: 18,
    status: 'active',
  },
  {
    id: 'ag2',
    name: 'Абдуллаева Нилуфар',
    phone: '998913002010',
    region: 'samarkand',
    lead: 'Юлдашев Р.',
    merchants: 9,
    status: 'active',
  },
  {
    id: 'ag3',
    name: 'Каримова Лола',
    phone: '998935117788',
    region: 'tashkent',
    lead: 'Юлдашев Р.',
    merchants: 12,
    status: 'active',
  },
  {
    id: 'ag4',
    name: 'Хасанов Бобур',
    phone: '998977401122',
    region: 'fergana',
    lead: null,
    merchants: 3,
    status: 'blocked',
  },
];

const banks: Bank[] = [
  {
    id: 'bk1',
    name: 'Ипотека банк',
    branches: 12,
    admin: { name: 'Исмоилова Е.', phone: '998712003040' },
    merchants: 24,
    status: 'active',
    openRequests: 1,
  },
  {
    id: 'bk2',
    name: 'Капиталбанк',
    branches: 8,
    admin: { name: 'Назаров Ш.', phone: '998712005060' },
    merchants: 11,
    status: 'active',
    openRequests: 0,
  },
  {
    id: 'bk3',
    name: 'Хамкорбанк',
    branches: 9,
    admin: { name: null, phone: '998732441010' },
    merchants: 0,
    status: 'invited',
    openRequests: 0,
  },
];

const TRADE_NAMES = [
  'Пример Савдо',
  'Tech Mall',
  'Oila Mebel',
  'Zamon Electronics',
  'Baraka Market',
  'Gold Phone',
  'Nur Optika',
  'Asia Textile',
  'Smart Uy',
  'Mebel Lux',
  'Dilshod Avto',
  'Grand Shoes',
  'Sog‘lom Hayot',
  'Bolajon',
  'Orient Home',
  'Ipak Yo‘li',
  'Najot Farm',
  'Yangi Savdo',
  'Halol Savdo',
  'Comfort Plus',
  'Daryo Sport',
  'Megastroy',
  'Lazzat Food',
  'Kitob Olami',
  'Ziyo Optics',
  'Elegant Style',
  'Mobi Center',
  'Yashil Bog‘',
];
const LEGAL_FORMS = ['ООО', 'ЧП', 'ООО', 'ИП'] as const;
const DIRECTORS = [
  'Каримов А. Б.',
  'Юсупов Ш. Р.',
  'Рахимова Н. А.',
  'Турсунов Б. К.',
  'Алиева М. С.',
  'Хайдаров Ж. Т.',
];
/** Tashkent is weighted ×3 — most merchants are there. */
const WEIGHTED_REGIONS: Region[] = ['tashkent', 'tashkent', ...REGIONS];

function bindingFor(index: number): MerchantDetails['binding'] {
  const channel: Channel =
    index === 3 ? 'self' : (['agent', 'agent', 'bank', 'self', 'landing'] as const)[index % 5];
  const since = ago(int(5, 120), 'day');
  if (channel === 'agent') {
    const agent = index === 0 ? agents[0] : pick(agents.slice(0, 3));
    return { channel, owner: { id: agent.id, name: agent.name }, since };
  }
  if (channel === 'bank') {
    const bank = pick(banks.slice(0, 2));
    return { channel, owner: { id: bank.id, name: bank.name }, since };
  }
  return { channel, since };
}

function terminalsFor(index: number, products: ProductCode[]): Terminal[] {
  if (index === 0) {
    const s = (tid: string, status: TerminalStatus, extra: Partial<Terminal> = {}): Terminal => ({
      tid,
      mid: '900012345',
      product: 'uzcard',
      status,
      ...extra,
    });
    return [
      s('10000101', 'active'),
      s('10000102', 'active'),
      s('10000201', 'active'),
      s('10000202', 'error', { reason: 'whitelist_timeout' }),
      s('10000301', 'active'),
      s('10000302', 'rejected', { reason: 'mcc_stoplist', reasonParams: { mcc: '7995' } }),
    ];
  }
  const count = int(1, 5);
  const mid = String(900_000_000 + index * 1_117);
  return Array.from({ length: count }, (_, i) => ({
    tid: String(20_000_000 + index * 100 + i + 1),
    mid,
    product: products[i % products.length],
    status: rand() > 0.9 ? 'pending' : 'active',
  }));
}

function buildMerchant(trade: string, index: number): MerchantDetails {
  const products: ProductCode[] = index % 4 === 1 ? ['uzcard', 'islamic'] : ['uzcard'];
  const terminalList = terminalsFor(index, products);
  const count = (status: TerminalStatus) => terminalList.filter((t) => t.status === status).length;
  const registeredAt = ago(int(10, 200), 'day');
  const binding = bindingFor(index);
  const offers: MerchantDetails['offers'] = [
    { document: 'platform', version: '1.0', signedAt: registeredAt, signDeadline: null },
    { document: 'uzcard', version: '1.0', signedAt: registeredAt, signDeadline: null },
  ];
  if (index % 3 === 0) {
    offers.push({
      document: 'uzcard',
      version: '1.1',
      signedAt: null,
      signDeadline: dayjs().add(9, 'day').toISOString(),
    });
  }
  if (products.includes('islamic'))
    offers.push({ document: 'islamic', version: '1.0', signedAt: registeredAt, signDeadline: null });

  return {
    id: `m${index + 1}`,
    name: `${['ООО', 'ООО', 'ЧП'][index] ?? pick(LEGAL_FORMS)} «${trade}»`,
    inn: String(301_234_567 + index * 1_904_311).slice(0, 9),
    region: index === 0 ? 'tashkent' : pick(WEIGHTED_REGIONS),
    status: index === 3 ? 'blocked' : 'active',
    binding,
    products,
    terminals: {
      total: terminalList.length,
      active: count('active'),
      error: count('error'),
      rejected: count('rejected'),
    },
    unsignedOffers: offers.filter((o) => !o.signedAt).length,
    director: index === 0 ? 'Каримов А. Б.' : pick(DIRECTORS),
    phone: `99890${String(1_234_567 + index * 7_919).slice(0, 7)}`,
    registeredAt,
    offers,
    terminalList,
    channelHistory: [{ at: binding.since, binding, by: binding.owner ? binding.owner.name : 'system' }],
    pendingApproval: null,
  };
}

const merchants = TRADE_NAMES.map(buildMerchant);
const byId = (id: string) => merchants.find((m) => m.id === id)!;

/** Breaks one terminal of a merchant so the monitoring list and the merchant card agree. */
function breakTerminal(
  merchantId: string,
  product: ProductCode,
  reason: TerminalError['reason'],
  since: string,
): TerminalError {
  const merchant = byId(merchantId);
  const terminal =
    merchant.terminalList.find((t) => t.reason === reason) ??
    merchant.terminalList.find((t) => t.product === product && t.status === 'active') ??
    merchant.terminalList[0];
  terminal.status = 'error';
  terminal.reason = reason;
  terminal.product = product;
  return {
    tid: terminal.tid,
    mid: terminal.mid,
    merchantId,
    merchantName: merchant.name,
    product,
    reason,
    since,
    comment: null,
  };
}

const terminalErrors: TerminalError[] = [
  breakTerminal('m1', 'uzcard', 'whitelist_timeout', ago(5, 'day')),
  breakTerminal('m3', 'uzcard', 'mid_closed', ago(2, 'day')),
  breakTerminal('m2', 'islamic', 'product_api_down', ago(7, 'hour')),
];

const reconciliation: ReconMismatch[] = [
  {
    id: 'r1',
    tid: '10000301',
    merchantId: 'm1',
    merchantName: byId('m1').name,
    ours: 'active',
    processing: 'absent',
  },
  {
    id: 'r2',
    tid: '20000202',
    merchantId: 'm2',
    merchantName: byId('m2').name,
    ours: 'disabled',
    processing: 'listed',
  },
];

const whitelist: WhitelistState = { enabled: true, rateLimitPerMinute: 120, currentRate: 12 };

const offerVersions: OfferVersion[] = [
  {
    id: 'ov1',
    document: 'uzcard',
    version: '1.1',
    effectiveFrom: ago(21, 'day'),
    signDeadline: dayjs().add(9, 'day').toISOString(),
    signed: 1240,
    unsigned: 312,
    status: 'signing',
    fileName: 'offer_uzcard_v1.1.pdf',
  },
  {
    id: 'ov2',
    document: 'uzcard',
    version: '1.0',
    effectiveFrom: ago(61, 'day'),
    signDeadline: null,
    signed: 1552,
    unsigned: null,
    status: 'previous',
    fileName: 'offer_uzcard_v1.0.pdf',
  },
  {
    id: 'ov3',
    document: 'platform',
    version: '1.0',
    effectiveFrom: ago(61, 'day'),
    signDeadline: null,
    signed: 1552,
    unsigned: null,
    status: 'current',
    fileName: 'offer_platform_v1.0.pdf',
  },
  {
    id: 'ov4',
    document: 'islamic',
    version: '1.0',
    effectiveFrom: ago(61, 'day'),
    signDeadline: null,
    signed: 318,
    unsigned: null,
    status: 'current',
    fileName: 'offer_islamic_v1.0.pdf',
  },
];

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

const mcc: MccEntry[] = [
  { code: '7995', description: 'Азартные игры', addedAt: ago(61, 'day') },
  { code: '5993', description: 'Табачные изделия', addedAt: ago(61, 'day') },
  { code: '6051', description: 'Криптовалюта, квази-кэш', addedAt: ago(61, 'day') },
];

const categories: MerchantCategory[] = [
  ['Электроника и техника', 'Elektronika va texnika'],
  ['Одежда и обувь', 'Kiyim va poyabzal'],
  ['Мебель', 'Mebel'],
  ['Продукты', 'Oziq-ovqat'],
  ['Красота и здоровье', 'Go‘zallik va salomatlik'],
  ['Оптика', 'Optika'],
  ['Автотовары', 'Avtotovarlar'],
].map(([ru, uz], i) => ({ id: `c${i + 1}`, name: { ru, uz }, merchants: int(4, 380) }));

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
    event: 'terminal_live',
    text: {
      ru: 'Терминал {tid} принимает рассрочку. Покупатели уже могут ей пользоваться.',
      uz: '{tid} terminali muddatli to‘lovni qabul qilmoqda.',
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
];

const moderation: ModerationCard[] = [
  ['m1', 'Пример Савдо', 'c1', 'primer-savdo.uz', 30],
  ['m6', 'Gold Phone', 'c1', 'goldphone.uz', 2 * 60],
  ['m7', 'Nur Optika', 'c6', null, 5 * 60],
  ['m2', 'Tech Mall', 'c1', 'techmall.uz', 24 * 60],
].map(([merchantId, tradeName, categoryId, website, minutes], i) => ({
  id: `mod${i + 1}`,
  merchantId: merchantId as string,
  tradeName: tradeName as string,
  legalName: byId(merchantId as string).name,
  categoryId: categoryId as string,
  website: website as string | null,
  logo: { url: null, format: 'PNG', sizeKb: int(80, 900) },
  submittedAt: ago(minutes as number, 'minute'),
}));

const approvals: ApprovalRecord[] = [
  {
    id: 'a1',
    kind: 'merchant_block',
    target: byId('m1').name,
    merchantId: 'm1',
    reason: 'Заявка банка-эквайера Ипотека банк',
    createdBy: { id: 's2', name: 'Саидова Н.' },
    createdAt: ago(4, 'day'),
    payload: { kind: 'merchant_block', merchantId: 'm1' },
  },
  {
    id: 'a2',
    kind: 'offer_publish',
    target: 'Оферта платформы v1.1',
    reason: 'Новая редакция от юристов',
    createdBy: { id: 's1', name: 'Юлдашев Р.' },
    createdAt: ago(1, 'day'),
    payload: {
      kind: 'offer_publish',
      document: 'platform',
      version: {
        id: 'ov5',
        document: 'platform',
        version: '1.1',
        effectiveFrom: dayjs().add(14, 'day').toISOString(),
        signDeadline: dayjs().add(44, 'day').toISOString(),
        signed: 0,
        unsigned: null,
        status: 'signing',
        fileName: 'offer_platform_v1.1.pdf',
      },
    },
  },
  {
    id: 'a3',
    kind: 'whitelist_remove',
    target: 'TID 10000301',
    reason: 'Расхождение сверки',
    createdBy: { id: 's2', name: 'Саидова Н.' },
    createdAt: ago(3, 'hour'),
    payload: { kind: 'whitelist_remove', mismatchId: 'r1' },
  },
];
byId('m1').pendingApproval = approvals[0];

const audit: AuditEntry[] = [
  {
    id: 'l1',
    at: ago(3, 'hour'),
    actor: { id: 's2', name: 'Саидова Н.' },
    action: 'approval_requested',
    target: 'Снятие из whitelist · TID 10000301',
  },
  {
    id: 'l2',
    at: ago(1, 'day'),
    actor: { id: 's1', name: 'Юлдашев Р.' },
    action: 'offer_uploaded',
    target: 'Оферта платформы v1.1',
  },
  {
    id: 'l3',
    at: ago(4, 'day'),
    actor: { id: 's2', name: 'Саидова Н.' },
    action: 'approval_requested',
    target: `Блокировка · ${byId('m1').name}`,
  },
  {
    id: 'l4',
    at: ago(5, 'day'),
    actor: { id: 's5', name: 'Расулов Т.' },
    action: 'terminal_retry',
    target: 'TID 20000117',
  },
  {
    id: 'l5',
    at: ago(6, 'day'),
    actor: { id: 's3', name: 'Мирзаев Д.' },
    action: 'card_approved',
    target: 'Mebel Lux',
  },
];

const stuck: StuckMerchant[] = [
  { merchantId: 'm5', merchantName: 'Baraka Market', reason: 'key_not_found', days: 4 },
  { merchantId: 'm2', merchantName: 'Tech Mall', reason: 'certificate_expired', days: 2 },
  { merchantId: 'm4', merchantName: 'Zamon Electronics', reason: 'no_first_sale', days: 6 },
];

export function createSeed() {
  return {
    staff,
    agents,
    banks,
    merchants,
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
    stuck,
    unfinishedRegistrations: 31,
  };
}

export type MockDb = ReturnType<typeof createSeed>;
