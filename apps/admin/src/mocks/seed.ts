import dayjs from 'dayjs';
import type { Approval } from '@/features/approvals/types';
import { merchantCategoryCatalog } from '@uzcard/mock-kit';
import type {
  InnStopEntry,
  MccEntry,
  NotificationTemplate,
  OfferVersion,
  Product,
} from '@/features/dictionaries/types';
import type { FunnelStageCode, StuckReason } from '@/features/funnel/types';
import type {
  Branch,
  ChannelBinding,
  MerchantDetails,
  MerchantEvent,
  MerchantOffer,
  MerchantStage,
  MerchantUser,
  ReassignPayload,
  Terminal,
  TerminalReason,
  TerminalStatus,
} from '@/features/merchants/types';
import { MERCHANT_STAGES } from '@/features/merchants/types';
import type { BranchPhotoReview, ModerationCard } from '@/features/moderation/types';
import type { RegistrationIssue } from '@/features/registrations/types';
import type { Ticket } from '@/features/support/types';
import type { ReconMismatch, TerminalError, WhitelistState } from '@/features/monitoring/types';
import type { Agent, Bank } from '@/features/partners/types';
import type { AuditAction, AuditEntry, StaffMember } from '@/features/staff/types';
import { ROLE_PERMISSIONS, type RolePermissions } from '@/shared/auth/permissions';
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
    | { kind: 'offer_publish'; document: OfferDocument; version: OfferVersion }
    | { kind: 'offer_withdraw'; versionId: string }
    | { kind: 'product_hide' | 'product_show'; product: ProductCode }
    | { kind: 'bank_block' | 'bank_unblock'; bankId: string }
    | { kind: 'terminal_suspend'; merchantId: string; tid: string }
    | { kind: 'merchant_2fa_reset'; merchantId: string; userId: string };
};

/** One onboarding attempt; registrations that are completed become merchants. */
export interface PipelineEntry {
  id: string;
  merchantId: string | null;
  name: string;
  inn: string;
  phone: string;
  channel: Channel;
  ownerId: string | null;
  region: Region;
  startedAt: string;
  reached: FunnelStageCode;
  /** Registered merchants that added a branch but attached no terminals to it yet. */
  branchWithoutTerminals: boolean;
  /** Hours spent reaching each stage from the previous one (index aligned with stages). */
  stageHours: (number | null)[];
  stuck: StuckReason | null;
  /** Why an unfinished registration stopped; null once registered. */
  issue: RegistrationIssue | null;
  remindedAt: string | null;
}

export const FUNNEL_STAGES: FunnelStageCode[] = [
  'started',
  'link_opened',
  'eds_signed',
  'registered',
  'branch_ready',
  'connected',
  'first_sale',
];

/** A registration link lives this long; older unfinished attempts are no longer followed up. */
export const REGISTRATION_LINK_DAYS = 30;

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
    ['s8', 'Хамидова З.', 'z.khamidova', 'marketing', 2, 'day', 'session_closed'],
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

/** Group leads report to an Uzcard employee; agents report to a group lead. */
const agents: Agent[] = (
  [
    ['ag3', 'Каримова Лола', 'l.karimova', '998935117788', 'tashkent', 'lead', 'Юлдашев Р.', 'active'],
    ['ag4', 'Хасанов Бобур', 'b.khasanov', '998977401122', 'fergana', 'lead', 'Расулов Т.', 'active'],
    ['ag1', 'Тошматов Азиз', 'a.toshmatov', '998905554433', 'tashkent', 'agent', 'ag3', 'active'],
    ['ag2', 'Абдуллаева Нилуфар', 'n.abdullaeva', '998913002010', 'samarkand', 'agent', 'ag3', 'active'],
    ['ag5', 'Эргашев Санжар', 's.ergashev', '998946120033', 'bukhara', 'agent', 'ag4', 'active'],
    ['ag6', 'Мамадалиева Шахноза', 'sh.mamadalieva', '998991237744', 'andijan', 'agent', 'ag4', 'active'],
    ['ag7', 'Пулатов Жахонгир', 'j.pulatov', '998937771290', 'namangan', 'agent', 'ag4', 'blocked'],
  ] as const
).map(([id, name, login, phone, region, role, boss, status]) => ({
  id,
  name,
  login,
  phone,
  role,
  region,
  leadId: role === 'agent' ? boss : null,
  manager: role === 'lead' ? boss : null,
  links: 0,
  merchants: 0,
  status,
}));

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
  eds_signed: 0.86,
  registered: 0.85,
  branch_ready: 0.9,
  connected: 0.92,
  first_sale: 0.8,
};
const STAGE_HOURS: Record<FunnelStageCode, [number, number] | null> = {
  started: null,
  link_opened: [1, 20],
  eds_signed: [0, 2],
  registered: [0, 1],
  branch_ready: [2, 50],
  connected: [1, 30],
  first_sale: [10, 120],
};

function channelFor(index: number): { channel: Channel; ownerId: string | null } {
  if (index === 0) return { channel: 'agent', ownerId: 'ag1' };
  const roll = rand();
  if (roll < 0.42) return { channel: 'agent', ownerId: pick(activeAgents).id };
  if (roll < 0.68) return { channel: 'bank', ownerId: pick(activeBanks).id };
  if (roll < 0.9) return { channel: 'self', ownerId: null };
  return { channel: 'landing', ownerId: null };
}

const sentLink = (channel: Channel) => channel === 'agent' || channel === 'bank';

/** Where an unfinished registration stopped and why. */
function registrationIssue(reached: FunnelStageCode, channel: Channel, stuck: StuckReason | null) {
  const eds = (): RegistrationIssue =>
    stuck === 'certificate_expired' || (!stuck && chance(0.3)) ? 'certificate_expired' : 'key_not_found';
  switch (reached) {
    case 'started':
      return sentLink(channel) ? 'link_not_opened' : eds();
    case 'link_opened':
      return eds();
    case 'eds_signed':
      return pick(['phone_unconfirmed', 'name_taken', 'no_terminals'] as const);
    default:
      return null;
  }
}

function stuckReason(reached: FunnelStageCode, branchWithoutTerminals: boolean): StuckReason | null {
  switch (reached) {
    case 'link_opened':
      return pick(['key_not_found', 'certificate_expired'] as const);
    case 'registered':
      return branchWithoutTerminals ? 'no_terminals' : 'no_branch';
    case 'branch_ready':
      return 'not_connected';
    case 'connected':
      return 'no_first_sale';
    default:
      return null;
  }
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
    const branchWithoutTerminals = reached === 'registered' && chance(0.4);
    const stuck = daysAgo < 3 || daysAgo > 45 ? null : stuckReason(reached, branchWithoutTerminals);

    return {
      id: `p${index + 1}`,
      merchantId: null,
      name,
      inn: String(index === 0 ? 301_234_567 : 302_000_000 + index * 104_729 + int(0, 99)),
      phone: index === 0 ? '998901234567' : `998${pick(OPERATORS)}${pad(int(1_000_000, 9_999_999), 7)}`,
      channel,
      ownerId,
      region: index === 0 ? 'tashkent' : (agentRegion ?? pick(WEIGHTED_REGIONS)),
      startedAt: ago(daysAgo, 'day'),
      reached,
      branchWithoutTerminals,
      stageHours,
      stuck,
      issue: registrationIssue(reached, channel, stuck),
      remindedAt: null,
    };
  });
}

const pipeline = buildPipeline();
const reachedIndex = (entry: PipelineEntry) => FUNNEL_STAGES.indexOf(entry.reached);

/** Generated moments never land in the future: recent cohorts are cut off at «now». */
const notLaterThanNow = (moment: dayjs.Dayjs) => {
  const latest = dayjs().subtract(int(5, 40), 'minute');
  return moment.isAfter(latest) ? latest : moment;
};

/** Moment the entry reached the stage with this index. */
const stageAt = (entry: PipelineEntry, index: number) =>
  notLaterThanNow(
    dayjs(entry.startedAt)
      .add(
        entry.stageHours.slice(0, index + 1).reduce<number>((sum, h) => sum + (h ?? 0), 0),
        'hour',
      )
      .add(int(5, 50), 'minute'),
  );

const UZCARD_V11_FROM = dayjs().subtract(21, 'day');
const UZCARD_V11_DEADLINE = later(9, 'day');

function bindingFor(entry: PipelineEntry, since: string): ChannelBinding {
  const owner = [...agents, ...banks].find((o) => o.id === entry.ownerId);
  return { channel: entry.channel, owner: owner && { id: owner.id, name: owner.name }, since };
}

function merchantStage(entry: PipelineEntry): MerchantStage {
  switch (entry.reached) {
    case 'registered':
      return entry.branchWithoutTerminals ? 'branch_added' : 'registered';
    case 'branch_ready':
      return 'terminals_attached';
    case 'connected':
      return 'connected';
    default:
      return 'first_sale';
  }
}

const stageReached = (stage: MerchantStage, target: MerchantStage) =>
  MERCHANT_STAGES.indexOf(stage) >= MERCHANT_STAGES.indexOf(target);

/* — people and logins — */

// prettier-ignore
const LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k',
  л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'sh', ы: 'y', э: 'e', ю: 'yu', я: 'ya', ъ: '', ь: '',
};
const latin = (text: string) => [...text.toLowerCase()].map((ch) => LATIN[ch] ?? ch).join('');

/** «Каримов А. Б.» → `a.karimov` */
const loginOf = (name: string) => {
  const [surname, initial] = name.split(' ');
  return `${latin(initial?.charAt(0) ?? '')}.${latin(surname)}`;
};

const domainOf = (brand: string) =>
  latin(brand)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const ACCOUNTANTS = ['Юсупова Д. Р.', 'Сафарова М. А.', 'Ли Е. В.', 'Тураева Н. К.', 'Мансуров О. Т.'];
const CASHIERS = ['Рахимов С. А.', 'Ли А. О.', 'Нурматова З. Б.', 'Холиков Д. Ш.', 'Азимова Г. Р.'];

function usersFor(index: number, director: string, ownerLogin: string, phone: string, branches: Branch[]) {
  const phoneLike = () => `998${pick(OPERATORS)}${pad(int(1_000_000, 9_999_999), 7)}`;
  const users: MerchantUser[] = [
    {
      id: `u${index + 1}-1`,
      name: director,
      role: 'owner',
      login: ownerLogin,
      phone,
      status: 'active',
      twoFactor: index === 0 || chance(0.5),
      lastLoginAt: ago(int(1, 72), 'hour'),
    },
  ];
  if (index === 0 || chance(0.45)) {
    const name = index === 0 ? ACCOUNTANTS[0] : pick(ACCOUNTANTS);
    const locked = index === 0 || chance(0.25);
    users.push({
      id: `u${index + 1}-2`,
      name,
      role: 'accountant',
      login: loginOf(name),
      phone: phoneLike(),
      status: locked ? 'locked' : 'active',
      twoFactor: false,
      lastLoginAt: ago(int(6, 200), 'hour'),
    });
  }
  branches.slice(0, index === 0 ? 1 : int(0, 2)).forEach((branch, i) => {
    const name = index === 0 ? CASHIERS[0] : pick(CASHIERS);
    const invited = index === 0 || chance(0.3);
    users.push({
      id: `u${index + 1}-c${i + 1}`,
      name,
      role: 'cashier',
      login: invited ? null : loginOf(name),
      phone: phoneLike(),
      branchName: branch.address,
      status: invited ? 'invited' : 'active',
      twoFactor: false,
      lastLoginAt: invited ? null : ago(int(1, 48), 'hour'),
    });
  });
  return users;
}

/* — branches — */

const DISTRICTS: Record<Region, [district: string, short: string][]> = {
  tashkent: [
    ['Чиланзарский', 'Чиланзар'],
    ['Юнусабадский', 'Юнусабад'],
    ['Мирабадский', 'Мирабад'],
    ['Мирзо-Улугбекский', 'Буюк Ипак Йули'],
    ['Сергелийский', 'Сергели'],
    ['Шайхантахурский', 'Чорсу'],
    ['Яккасарайский', 'Бобур'],
    ['Яшнабадский', 'Тузель'],
  ],
  samarkand: [
    ['город Самарканд', 'Регистан'],
    ['Пастдаргомский', 'Джума'],
  ],
  bukhara: [
    ['город Бухара', 'Ляби-Хауз'],
    ['Каганский', 'Каган'],
  ],
  fergana: [
    ['город Фергана', 'центр'],
    ['Маргиланский', 'Маргилан'],
  ],
  andijan: [
    ['город Андижан', 'Бобур'],
    ['Асакинский', 'Асака'],
  ],
  namangan: [
    ['город Наманган', 'Чорсу'],
    ['Чустский', 'Чуст'],
  ],
};
const STREETS = ['ул. Навои', 'пр. Амира Темура', 'ул. Бунёдкор', 'ул. Мукими', 'ул. Бабура', 'ул. Фаробий'];
const REGION_CENTER: Record<Region, [number, number]> = {
  tashkent: [41.3111, 69.2797],
  samarkand: [39.6542, 66.9597],
  bukhara: [39.7747, 64.4286],
  fergana: [40.3864, 71.7864],
  andijan: [40.7821, 72.3442],
  namangan: [40.9983, 71.6726],
};
const HOURS: NonNullable<Branch['hours']>[] = [
  { days: 'weekdays', from: '09:00', to: '19:00' },
  { days: 'mon_sat', from: '10:00', to: '21:00' },
  { days: 'daily', from: '09:00', to: '22:00' },
];

const round5 = (n: number) => Math.round(n * 100_000) / 100_000;
const nearby = (region: Region) => {
  const [lat, lng] = REGION_CENTER[region];
  return { lat: round5(lat + (rand() - 0.5) * 0.08), lng: round5(lng + (rand() - 0.5) * 0.08) };
};

/** The demo merchant mirrors the merchant-cabinet fixture and the prototype. */
const DEMO_BRANCHES: Omit<Branch, 'id' | 'addedBy'>[] = [
  {
    name: 'Пример Савдо — Чиланзар',
    address: 'ул. Бунёдкор, 5',
    region: 'tashkent',
    district: 'Чиланзарский',
    location: { lat: 41.2957, lng: 69.2422 },
    hours: { days: 'weekdays', from: '10:00', to: '21:00' },
    photos: 3,
    photosApproved: true,
    hidden: false,
  },
  {
    name: 'Пример Савдо — Юнусабад',
    address: 'пр. Амира Темура, 88',
    region: 'tashkent',
    district: 'Юнусабадский',
    location: { lat: 41.3402, lng: 69.2851 },
    hours: { days: 'daily', from: '09:00', to: '22:00' },
    photos: 0,
    photosApproved: false,
    hidden: false,
  },
  {
    name: 'Savdo Market Sergeli',
    address: 'Янги Сергели, 3',
    region: 'tashkent',
    district: 'Сергелийский',
    location: { lat: 41.2275, lng: 69.2201 },
    hours: null,
    photos: 1,
    photosApproved: false,
    hidden: true,
  },
];

function branchesFor(index: number, entry: PipelineEntry, stage: MerchantStage, director: string): Branch[] {
  if (!stageReached(stage, 'branch_added')) return [];
  const agent = entry.channel === 'agent' ? agents.find((a) => a.id === entry.ownerId) : undefined;
  const addedBy = (): Branch['addedBy'] =>
    agent && chance(0.7) ? { kind: 'agent', name: agent.name } : { kind: 'merchant', name: director };

  if (index === 0)
    return DEMO_BRANCHES.map((b, i) => ({
      ...b,
      id: `b1-${i + 1}`,
      addedBy: i ? { kind: 'merchant', name: director } : { kind: 'agent', name: agent!.name },
    }));

  const count = stage === 'branch_added' ? 1 : int(1, 3);
  const districts = shuffled(DISTRICTS[entry.region]);
  return Array.from({ length: count }, (_, i) => {
    const [district, short] = districts[i % districts.length];
    const photos = int(0, 4);
    return {
      id: `b${index + 1}-${i + 1}`,
      name: i === 0 ? entry.name : `${entry.name} — ${short}`,
      address: `${pick(STREETS)}, ${int(1, 120)}`,
      region: entry.region,
      district,
      location: chance(0.92) ? nearby(entry.region) : null,
      hours: chance(0.9) ? pick(HOURS) : null,
      photos,
      photosApproved: photos > 0 && chance(0.8),
      hidden: false,
      addedBy: addedBy(),
    };
  });
}

/* — terminals and offers — */

const FIXED_TERMINALS: [tid: string, branch: number][] = [
  ['10000101', 0],
  ['10000102', 0],
  ['10000201', 1],
  ['10000202', 1],
  ['10000301', 2],
  ['10000302', 2],
];

function terminalsFor(
  index: number,
  stage: MerchantStage,
  products: ProductCode[],
  branches: Branch[],
): Terminal[] {
  const connected = stageReached(stage, 'connected');
  const attached = stageReached(stage, 'terminals_attached');
  if (index === 0)
    return FIXED_TERMINALS.map(([tid, branch]) => ({
      tid,
      mid: '900012345',
      product: 'uzcard',
      branchId: branches[branch].id,
      status: 'active',
    }));

  const mid = String(900_100_000 + index * 137);
  return Array.from({ length: int(1, 6) }, (_, i) => ({
    tid: `2${pad(index, 3)}${pad(i + 1, 4)}`,
    mid,
    product: connected ? (products.includes('islamic') && i % 3 === 2 ? 'islamic' : 'uzcard') : null,
    branchId: attached ? branches[i % branches.length].id : null,
    status: connected ? (chance(0.05) ? 'pending' : 'active') : 'not_connected',
  }));
}

/** Platform offer is accepted at registration; a product offer is signed with the first connection. */
function offersFor(registeredAt: string, connectedAt: string | undefined, islamic: boolean): MerchantOffer[] {
  const offers: MerchantOffer[] = [
    { document: 'platform', version: '1.0', signedAt: registeredAt, signDeadline: null },
  ];
  if (!connectedAt) return offers;
  if (dayjs(connectedAt).isBefore(UZCARD_V11_FROM)) {
    offers.push({ document: 'uzcard', version: '1.0', signedAt: connectedAt, signDeadline: null });
    const signedNew = chance(0.72);
    offers.push({
      document: 'uzcard',
      version: '1.1',
      signedAt: signedNew ? dayjs(UZCARD_V11_FROM).add(int(1, 18), 'day').toISOString() : null,
      signDeadline: signedNew ? null : UZCARD_V11_DEADLINE,
    });
  } else {
    offers.push({ document: 'uzcard', version: '1.1', signedAt: connectedAt, signDeadline: null });
  }
  if (islamic)
    offers.push({ document: 'islamic', version: '1.0', signedAt: connectedAt, signDeadline: null });
  return offers;
}

function eventsFor(
  merchant: Pick<
    MerchantDetails,
    'id' | 'binding' | 'director' | 'journey' | 'branchList' | 'terminalList' | 'users'
  >,
  startedAt: string,
): MerchantEvent[] {
  const { journey, branchList, terminalList, users } = merchant;
  const events: Omit<MerchantEvent, 'id'>[] = [];
  if (merchant.binding.owner && merchant.binding.channel === 'agent')
    events.push({ at: startedAt, kind: 'link_sent', params: { by: merchant.binding.owner.name } });
  if (journey.registered) {
    events.push({
      at: dayjs(journey.registered).subtract(12, 'minute').toISOString(),
      kind: 'eds_signed',
      params: { name: merchant.director },
    });
    events.push({ at: journey.registered, kind: 'registered' });
  }
  if (journey.branch_added && branchList[0]) {
    const attached = terminalList.filter((t) => t.branchId === branchList[0].id).length;
    events.push({
      at: journey.branch_added,
      kind: 'branch_added',
      params: { branch: branchList[0].name, terminals: String(attached) },
    });
  }
  if (journey.connected)
    events.push({
      at: journey.connected,
      kind: 'terminals_connected',
      params: {
        tids: terminalList
          .slice(0, 2)
          .map((t) => t.tid)
          .join(', '),
      },
    });
  if (journey.first_sale) events.push({ at: journey.first_sale, kind: 'first_sale' });
  for (const user of users) {
    if (user.role === 'owner' && user.lastLoginAt)
      events.push({
        at: user.lastLoginAt,
        kind: 'owner_login',
        params: { twoFactor: String(user.twoFactor) },
      });
    if (user.status === 'locked' && user.lastLoginAt)
      events.push({ at: user.lastLoginAt, kind: 'login_locked', params: { name: user.name } });
  }
  return events
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((event, i) => ({ ...event, id: `${merchant.id}-e${i + 1}` }));
}

function buildMerchant(entry: PipelineEntry, index: number): MerchantDetails {
  const id = `m${index + 1}`;
  const stage = merchantStage(entry);
  const at = (stageIndex: number) => stageAt(entry, stageIndex).toISOString();
  const registeredAt = at(3);
  const journey: MerchantDetails['journey'] = { registered: registeredAt };
  if (stage === 'branch_added')
    journey.branch_added = notLaterThanNow(dayjs(registeredAt).add(int(2, 30), 'hour')).toISOString();
  if (stageReached(stage, 'terminals_attached')) journey.branch_added = journey.terminals_attached = at(4);
  if (stageReached(stage, 'connected')) journey.connected = at(5);
  if (stageReached(stage, 'first_sale')) journey.first_sale = at(6);

  const islamic = index !== 0 && !!journey.connected && chance(0.2);
  const products: ProductCode[] = journey.connected ? (islamic ? ['uzcard', 'islamic'] : ['uzcard']) : [];
  const director = index === 0 ? 'Каримов А. Б.' : pick(DIRECTORS);
  const ownerLogin = loginOf(director);
  const branchList = branchesFor(index, entry, stage, director);
  const terminalList = terminalsFor(index, stage, products, branchList);
  const binding = bindingFor(entry, registeredAt);
  const offers = offersFor(registeredAt, journey.connected, islamic);
  const legalForm = index === 0 ? 'ООО' : pick(LEGAL_FORMS);
  const users = usersFor(index, director, ownerLogin, entry.phone, branchList);

  const merchant: MerchantDetails = {
    id,
    name: `${legalForm} «${entry.name}»`,
    brand: entry.name,
    inn: entry.inn,
    region: entry.region,
    category: categoryOf(entry.name),
    status: 'active',
    stage,
    binding,
    products,
    terminals: { total: 0, active: 0, pending: 0, error: 0, rejected: 0, notConnected: 0 },
    branches: branchList.length,
    branchesByAgent: branchList.some((b) => b.addedBy.kind === 'agent'),
    unsignedOffers: offers.filter((o) => !o.signedAt).length,
    director,
    phone: entry.phone,
    email: `${ownerLogin.replace('.', '')}@${domainOf(entry.name)}.uz`,
    ownerLogin,
    registeredAt,
    journey,
    offers,
    terminalList,
    branchList,
    users,
    events: [],
    channelHistory: [{ at: registeredAt, binding, by: binding.owner?.name ?? 'system' }],
    pendingApproval: null,
  };
  merchant.events = eventsFor(merchant, entry.startedAt);
  return merchant;
}

const merchants: MerchantDetails[] = [];
for (const entry of pipeline.filter((e) => reachedIndex(e) >= FUNNEL_STAGES.indexOf('registered'))) {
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
/** Only connected terminals can fail in processing. */
const isConnected = (m: MerchantDetails) => stageReached(m.stage, 'connected');
const errorCandidates = shuffled(
  merchantsWhere((m) => m.id !== 'm1' && isConnected(m) && m.terminalList.length > 1),
);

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
    product: terminal.product ?? 'uzcard',
    reason,
    since: ago(int(2, 140), 'hour'),
    comment: i === 2 ? 'Связались с банком-эквайером, ждём ответ' : null,
  };
});

for (const [merchant, mcc] of shuffled(
  merchantsWhere((m) => isConnected(m) && m.terminalList.length > 2 && m.id !== 'm1'),
)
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
    t.status === 'rejected' || t.status === 'not_connected'
      ? t
      : { ...t, status: 'suspended', reason: 'merchant_blocked' },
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
    notConnected: count('not_connected'),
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
).map(([code, description, days]) => ({
  code,
  description,
  addedAt: ago(days, 'day'),
  enabled: code !== '7273',
}));

const innStoplist: InnStopEntry[] = (
  [
    ['305000000', 'Запрос службы безопасности', 40],
    ['304118900', 'Решение суда о банкротстве', 26],
  ] as const
).map(([inn, reason, days]) => ({ inn, reason, addedAt: ago(days, 'day') }));

const categories = merchantCategoryCatalog();
/** Subcategory keys no longer offered to new merchants and branches. */
const hiddenCategories: string[] = ['electronics.used'];

/** Order follows the merchant's path: registration, sign-in, terminals, offers, branches. */
// prettier-ignore
const TEMPLATE_PLAN: [
  event: NotificationTemplate['event'],
  ru: string,
  uz: string,
  updatedDaysAgo: number,
  channels: 'sms' | 'cabinet' | 'both',
  mandatory: boolean,
][] = [
  ['registration_agent_link', '{agent} из Uzcard подготовил подключение {brand} к рассрочке. Зарегистрируйтесь по ссылке: {link}', '{agent} (Uzcard) {brand} uchun muddatli to‘lovga ulanishni tayyorladi. Havola orqali ro‘yxatdan o‘ting: {link}', 12, 'sms', true],
  ['registration_reminder', 'Регистрация в UZCARD Merchant не завершена. Продолжите по ссылке: {link}', 'UZCARD Merchant’da ro‘yxatdan o‘tish tugallanmadi. Havola orqali davom eting: {link}', 12, 'sms', false],
  ['otp', 'Код подтверждения: {code}. Никому его не сообщайте.', 'Tasdiqlash kodi: {code}. Uni hech kimga aytmang.', 90, 'sms', true],
  ['password_reset', 'Ссылка для нового пароля: {link}. Действует 30 минут.', 'Yangi parol uchun havola: {link}. 30 daqiqa amal qiladi.', 90, 'sms', true],
  ['staff_invite', '{merchant} приглашает вас в кабинет UZCARD Merchant. Задайте пароль по ссылке: {link}', '{merchant} sizni UZCARD Merchant kabinetiga taklif qiladi. Havola orqali parol o‘rnating: {link}', 60, 'sms', true],
  ['first_login_branch', 'Добавьте филиал и прикрепите к нему терминалы — без этого рассрочку не подключить.', 'Filial qo‘shing va unga terminallarni biriktiring — busiz muddatli to‘lovni ulab bo‘lmaydi.', 12, 'both', false],
  ['terminal_live', 'Терминал {tid} принимает рассрочку. Покупатели уже могут ей пользоваться.', '{tid} terminali muddatli to‘lovni qabul qilmoqda. Xaridorlar undan foydalanishi mumkin.', 45, 'cabinet', false],
  ['terminal_connect_failed', 'Терминал {tid}: не удалось подключить рассрочку. Нажмите «Повторить» в кабинете.', '{tid} terminali: muddatli to‘lovni ulab bo‘lmadi. Kabinetda «Qayta urinish» tugmasini bosing.', 30, 'both', false],
  ['offer_new_version', 'Опубликована новая версия оферты {document} v{version}. Подпишите до {deadline}.', '{document} ofertasining yangi v{version} versiyasi e’lon qilindi. {deadline} gacha imzolang.', 21, 'both', true],
  ['offer_reminder', 'Осталось {days} дн., чтобы подписать оферту {document} v{version}. Иначе рассрочка будет приостановлена.', '{document} v{version} ofertasini imzolash uchun {days} kun qoldi. Aks holda muddatli to‘lov to‘xtatiladi.', 21, 'both', false],
  ['branch_photo_rejected', 'Фото филиала «{branch}» отклонено: {reason}. Загрузите другое.', '«{branch}» filiali surati rad etildi: {reason}. Boshqasini yuklang.', 8, 'cabinet', false],
  ['branch_unpublished', 'Филиал «{branch}» не опубликован: {reason}.', '«{branch}» filiali e’lon qilinmadi: {reason}.', 45, 'cabinet', false],
  ['merchant_blocked', 'Приём рассрочки приостановлен по заявке банка-эквайера. Кабинет и документы доступны.', 'Ekvayer bank arizasiga ko‘ra muddatli to‘lov qabul qilish to‘xtatildi. Kabinet va hujjatlar ochiq.', 60, 'both', true],
];

const templates: NotificationTemplate[] = TEMPLATE_PLAN.map(([event, ru, uz, days, channels, mandatory]) => ({
  event,
  text: { ru, uz },
  placeholders: [...new Set([...ru.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))],
  updatedAt: ago(days, 'day'),
  channels: { sms: channels !== 'cabinet', cabinet: channels !== 'sms' },
  mandatory,
  enabled: true,
}));

/* ───────────── moderation ───────────── */

const tradeOf = (merchant: MerchantDetails) => merchant.brand;

/** Where a card came from follows the merchant's history: fresh registration, agent draft or a new logo. */
function cardSource(merchant: MerchantDetails): ModerationCard['source'] {
  const recent = dayjs(merchant.registeredAt).isAfter(dayjs().subtract(14, 'day'));
  if (recent && merchant.binding.channel === 'agent' && merchant.binding.owner)
    return { kind: 'agent_draft', agentName: merchant.binding.owner.name };
  if (recent) return { kind: 'registration', at: merchant.registeredAt };
  return { kind: 'logo_change', at: ago(int(1, 30), 'hour') };
}

const moderation: ModerationCard[] = [
  byId('m1'),
  ...shuffled(merchants.filter((m) => m.id !== 'm1')).slice(0, 6),
].map((merchant, i) => ({
  id: `mod${i + 1}`,
  merchantId: merchant.id,
  tradeName: tradeOf(merchant),
  legalName: merchant.name,
  category: merchant.category,
  source: merchant.id === 'm1' ? { kind: 'logo_change', at: ago(40, 'minute') } : cardSource(merchant),
  logo: { url: null, format: pick(['PNG', 'PNG', 'SVG']), sizeKb: int(60, 900) },
  submittedAt: ago(30 + i * int(40, 300), 'minute'),
}));

/** Photos wait for review only on branches whose photos are not approved yet. */
const photoReviews: BranchPhotoReview[] = merchants
  .flatMap((merchant) =>
    merchant.branchList
      .filter((b) => b.photos > 0 && !b.photosApproved)
      .map((branch) => ({ merchant, branch })),
  )
  .slice(0, 5)
  .map(({ merchant, branch }, i) => ({
    id: `ph${i + 1}`,
    merchantId: merchant.id,
    merchantName: merchant.brand,
    branchName: branch.name,
    address: branch.address,
    uploadedBy: branch.addedBy,
    photos: branch.photos,
    submittedAt: ago(20 + i * int(30, 200), 'minute'),
  }));

/* ───────────── merchant support chat ───────────── */

const TICKET_PLAN: [
  status: Ticket['status'],
  topic: string,
  messages: [from: 'merchant' | 'support', text: string][],
][] = [
  [
    'open',
    'Терминал {tid} в ошибке',
    [['merchant', 'Здравствуйте, терминал {tid} третий день в ошибке, кнопка «Повторить» не помогает.']],
  ],
  [
    'open',
    'Не могу добавить филиал',
    [
      ['merchant', 'Не могу добавить филиал: карта не ставит точку.'],
      ['support', 'Нажмите на карту в нужном месте или найдите адрес в строке поиска над картой.'],
      ['merchant', 'Получилось, спасибо. А как подключить терминалы к рассрочке?'],
    ],
  ],
  [
    'open',
    'Где акт сверки за ноябрь',
    [['merchant', 'Подскажите, где скачать акт сверки за ноябрь? В «Документах» его нет.']],
  ],
  [
    'closed',
    'Как подключить Исламскую рассрочку',
    [
      ['merchant', 'Хотим подключить Исламскую рассрочку на двух терминалах.'],
      ['support', 'Откройте «Терминалы», выберите терминалы и нажмите «Подключить» — оферту подпишете ЭЦП.'],
      ['merchant', 'Подключили, спасибо!'],
    ],
  ],
];

const tickets: Ticket[] = [
  byId('m1'),
  ...shuffled(merchantsWhere((m) => m.id !== 'm1' && m.status === 'active')).slice(0, TICKET_PLAN.length - 1),
].map((merchant, i) => {
  const [status, topic, messages] = TICKET_PLAN[i];
  const tid = merchant.terminalList[Math.min(3, merchant.terminalList.length - 1)].tid;
  const fill = (text: string) => text.replace('{tid}', tid);
  const author = merchant.users.find((u) => u.role === 'owner')!;
  const start = dayjs().subtract(int(1, 30) + i * 20, 'hour');
  return {
    id: `t${i + 1}`,
    merchantId: merchant.id,
    merchantName: merchant.brand,
    author: { name: author.name, role: author.role },
    topic: fill(topic),
    status,
    messages: messages.map(([from, text], k) => ({
      id: `t${i + 1}-${k + 1}`,
      from,
      text: fill(text),
      at: start.add(k * int(10, 90), 'minute').toISOString(),
      by: from === 'support' ? ref('s7').name : undefined,
    })),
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
      target: `${{ platform: 'Оферта платформы', uzcard: 'Оферта «UzCard BNPL»', islamic: 'Оферта «Исламская рассрочка»' }[document]} v${version}`,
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
for (const agent of agents) {
  agent.merchants = merchants.filter((m) => m.binding.owner?.id === agent.id).length;
  // not every sent link ends in a registration
  agent.links = agent.merchants + Math.round(agent.merchants * 0.7) + 2;
}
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
    innStoplist,
    categories,
    hiddenCategories,
    templates,
    rolePermissions: Object.fromEntries(
      Object.entries(ROLE_PERMISSIONS).map(([role, list]) => [role, [...list]]),
    ) as RolePermissions,
    moderation,
    photoReviews,
    tickets,
    approvals,
    audit,
  };
}

export type MockDb = ReturnType<typeof createSeed>;
