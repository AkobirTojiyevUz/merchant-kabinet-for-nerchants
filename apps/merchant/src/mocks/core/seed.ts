import dayjs from 'dayjs';
import type { HistoryEvent } from '@/features/terminals/types';
import type { MerchantProfile } from '@/features/profile/api';
import type { InstallmentTerm, ISODate, Me, Permission, SystemRole } from '@/shared/types/domain';
import type {
  Branch,
  BranchPhoto,
  IslamicCondition,
  MerchantNotification,
  NotificationType,
  OfferRecord,
  Terminal,
  TerminalProduct,
} from '@/shared/types/entities';

const at = (amount: number, unit: dayjs.ManipulateType) => dayjs().add(amount, unit).toISOString();
const ago = (amount: number, unit: dayjs.ManipulateType) => at(-amount, unit);
/** A moment `days` back at a given local time — keeps seeded events inside office hours. */
const dayAt = (days: number, time: string) => {
  const [h, m] = time.split(':').map(Number);
  return dayjs().subtract(days, 'day').hour(h).minute(m).second(0).millisecond(0).toISOString();
};

export const DEMO_PASSWORD = 'Komron';

/** A user as the backend stores it: the public profile plus credentials and lockout state. */
export type UserRecord = Omit<Me, 'memberships'> & {
  password: string;
  failedLogins: number;
  lockedUntil: ISODate | null;
};

export interface RoleRecord {
  id: string;
  merchantId: string;
  name: string;
  system: SystemRole | null;
  permissions: Permission[];
}

export interface MemberRecord {
  id: string;
  merchantId: string;
  userId: string | null;
  name: string;
  phone: string;
  roleId: string;
  scope: 'all' | string[];
  status: 'active' | 'invited' | 'expired' | 'blocked';
  invitedAt: ISODate | null;
  inviteToken: string | null;
}

/** Legal entity as stored: the profile card plus INN, status and lifecycle dates. */
export type MerchantRecord = Omit<MerchantProfile, 'visibleBranches'> & {
  id: string;
  /** «Наименование компании» from registration — unique across the platform, unlike the brand. */
  companyName: string;
  /** Uzcard agent who prepared the branches before registration, if any. */
  preparedBy: string | null;
  inn: string;
  status: 'active' | 'blocked';
  block: { reason: string; since: ISODate } | null;
  registeredAt: ISODate;
};

/** Terminal as stored: no derived suspension (the API layer applies it). */
export type StoredTerminal = Terminal & {
  merchantId: string;
  history: { at: ISODate; text: string; actor: string | null }[];
};

const OWNER = 'Каримов А. Б.';
const IPOTEKA = 'Ипотека банк';
const KAPITAL = 'Капиталбанк';
const HAMKOR = 'Хамкорбанк';

/* ───────────── users, entities, roles ───────────── */

const user = (
  id: string,
  fullName: string,
  shortName: string,
  phone: string,
  login: string,
  extra: Partial<UserRecord> = {},
): UserRecord => ({
  id,
  fullName,
  shortName,
  phone,
  login,
  email: null,
  password: DEMO_PASSWORD,
  twoFactor: false,
  failedLogins: 0,
  lockedUntil: null,
  ...extra,
});

const SYSTEM_ROLES: { system: SystemRole; permissions: Permission[] }[] = [
  { system: 'owner', permissions: ['profile', 'branches', 'termView', 'termManage', 'ops', 'export'] },
  { system: 'manager', permissions: ['profile', 'branches', 'termView', 'termManage', 'ops', 'export'] },
  { system: 'accountant', permissions: ['termView', 'ops', 'export'] },
  { system: 'cashier', permissions: ['termView', 'ops'] },
];

const rolesFor = (merchantId: string): RoleRecord[] =>
  SYSTEM_ROLES.map(({ system, permissions }) => ({
    id: `${merchantId}-${system}`,
    merchantId,
    name: system,
    system,
    permissions,
  }));

/* ───────────── branches ───────────── */

type BranchSeed = Omit<Branch, 'publication' | 'terminalIds'> & { merchantId: string };

const hours = (weekdays: string, saturday = weekdays, sunday = saturday) => ({ weekdays, saturday, sunday });

const PHOTO_LABELS = ['Фасад', 'Вход', 'Торговый зал', 'Касса', 'Витрина', 'Парковка'];

/** `statuses` is one letter per photo: o — approved, r — on review, x — rejected. */
const photos = (branchId: string, statuses: string): BranchPhoto[] =>
  [...statuses].map((code, i) => ({
    id: `${branchId}-p${i + 1}`,
    url: null,
    label: PHOTO_LABELS[i % PHOTO_LABELS.length],
    status: code === 'o' ? 'ok' : code === 'r' ? 'review' : 'rejected',
  }));

const branch = (
  merchantId: string,
  id: string,
  name: string,
  shortName: string,
  [address, district]: [address: string, district: string],
  location: [number, number],
  extra: Partial<BranchSeed> = {},
): BranchSeed => ({
  merchantId,
  id,
  name,
  shortName,
  city: 'Ташкент',
  district,
  address,
  phone: null,
  description: null,
  hours: hours('10:00–20:00'),
  location: { lat: location[0], lng: location[1] },
  photos: [],
  archived: false,
  hidden: false,
  ...extra,
});

/* ───────────── terminals ───────────── */

type HistorySeed = [daysAgo: number, event: HistoryEvent, params?: Record<string, string>, actor?: string];

const history = (events: HistorySeed[]) =>
  events
    .map(([days, event, params = {}, actor = null]) => ({
      at: dayAt(days, `${10 + (days % 8)}:${String((days * 7) % 60).padStart(2, '0')}`),
      text: JSON.stringify({ event, params }),
      actor,
    }))
    .sort((a, b) => b.at.localeCompare(a.at));

const live = (days: number): TerminalProduct => ({
  status: 'active',
  reason: null,
  updatedAt: ago(days, 'day'),
});

const conditions = (terms: InstallmentTerm[]): IslamicCondition[] =>
  [3, ...terms.filter((t) => t !== 3)].map((term) => ({
    term: term as InstallmentTerm,
    source: term === 3 ? 'default' : 'merchant',
    status: 'active',
  }));

interface TerminalSeed {
  tid: string;
  name?: string;
  model: string;
  bank: string;
  branchId: string | null;
  address: string;
  /** Days since the UZCARD product went live; null — not connected. */
  uzcard?: number | TerminalProduct | null;
  /** Islamic installment terms on top of the default 3 months. */
  islamic?: { days: number; terms: InstallmentTerm[] };
  mcc?: string;
  extraHistory?: HistorySeed[];
}

function terminal(merchantId: string, seed: TerminalSeed, branchName = ''): StoredTerminal {
  const uzcardDays = typeof seed.uzcard === 'number' ? seed.uzcard : 40;
  const uzcard = typeof seed.uzcard === 'number' ? live(seed.uzcard) : (seed.uzcard ?? null);
  const events: HistorySeed[] = [[uzcardDays + 12, 'synced']];
  if (seed.branchId) events.push([uzcardDays + 5, 'bound', { branch: branchName }, OWNER]);
  if (typeof seed.uzcard === 'number') {
    events.push(
      [seed.uzcard + 1, 'connect', { product: 'uzcard' }, OWNER],
      [seed.uzcard, 'applied', { product: 'uzcard' }],
    );
  }
  if (seed.islamic) {
    events.push(
      [seed.islamic.days + 1, 'connect', { product: 'islamic' }, OWNER],
      [seed.islamic.days, 'applied', { product: 'islamic' }],
      ...seed.islamic.terms.map<HistorySeed>((term, i) => [
        Math.max(1, seed.islamic!.days - 6 - i * 9),
        'condition_add',
        { term: String(term) },
        OWNER,
      ]),
    );
  }

  return {
    merchantId,
    tid: seed.tid,
    name: seed.name ?? null,
    mid: `9000${seed.tid.slice(-5)}`,
    model: seed.model,
    acquirerBank: seed.bank,
    address: seed.address,
    mcc: seed.mcc ?? '5732',
    branchId: seed.branchId,
    products: {
      uzcard,
      islamic: seed.islamic
        ? { ...live(seed.islamic.days), conditions: conditions(seed.islamic.terms) }
        : null,
    },
    history: history([...events, ...(seed.extraHistory ?? [])]),
  };
}

const PAX_A920 = 'PAX A920';
const PAX_S300 = 'PAX S300';
const INGENICO = 'Ingenico Move/5000';
const VERIFONE = 'Verifone V200c';

/* ───────────── notifications ───────────── */

type NotificationSeed = [
  id: string,
  type: NotificationType,
  daysAgo: number,
  params: Record<string, string>,
  link: string | null,
  state: 'action' | 'unread' | 'read',
];

const notification = (merchantId: string, [id, type, days, params, link, state]: NotificationSeed) => ({
  merchantId,
  id,
  type,
  actionable: state === 'action',
  read: state === 'read',
  createdAt: dayAt(days, `${9 + (days % 9)}:${String((days * 13) % 60).padStart(2, '0')}`),
  params,
  link,
});

export function createCoreSeed() {
  const users: UserRecord[] = [
    user('u1', 'Каримов Алишер Бахромович', OWNER, '998901234567', 'komron', {
      email: 'a.karimov@primer.uz',
    }),
    user('u2', 'Юсупова Дилноза Рустамовна', 'Юсупова Д.', '998935551234', 'd.yusupova', {
      email: 'buh@primer.uz',
      twoFactor: true,
    }),
    user('u3', 'Рахимов Санжар Олимович', 'Рахимов С.', '998971112233', 's.rakhimov'),
    user('u4', 'Норова Мадина Шавкатовна', 'Норова М.', '998944445566', 'm.norova'),
    user('u5', 'Ходжаева Нигора Бахтиёровна', 'Ходжаева Н.', '998977003311', 'n.khodjaeva'),
    user('u6', 'Алимова Шахноза', 'Алимова Ш.', '998946667788', 'sh.alimova'),
  ];

  const merchants: MerchantRecord[] = [
    {
      id: 'e1',
      companyName: 'Пример Савдо',
      preparedBy: null,
      legalName: 'ООО «Пример Савдо»',
      inn: '301234567',
      tradeName: 'Пример Савдо',
      category: 'electronics.electronics',
      site: 'primer-savdo.uz',
      email: 'a.karimov@primer.uz',
      phone: '998901234567',
      logo: { status: 'review', url: null },
      status: 'active',
      block: null,
      registeredAt: ago(160, 'day'),
    },
    {
      id: 'e2',
      companyName: 'Пример Логистик',
      preparedBy: null,
      legalName: 'ООО «Пример Логистик»',
      inn: '304876543',
      tradeName: 'Пример Логистик',
      category: 'services.courier',
      site: null,
      email: null,
      phone: '998901234567',
      logo: { status: 'none', url: null },
      status: 'active',
      block: null,
      registeredAt: ago(1, 'day'),
    },
    {
      id: 'e3',
      companyName: 'Karimov Trade',
      preparedBy: null,
      legalName: 'ЧП «Karimov Trade»',
      inn: '309112233',
      tradeName: 'Karimov Trade',
      category: 'home_and_garden.furniture',
      site: 'karimovtrade.uz',
      email: 'info@karimovtrade.uz',
      phone: '998901234567',
      logo: { status: 'ok', url: null },
      status: 'blocked',
      block: { reason: 'заявка банка-эквайера от 25.11.2026', since: ago(7, 'day') },
      registeredAt: ago(300, 'day'),
    },
  ];

  const roles: RoleRecord[] = [
    ...merchants.flatMap((m) => rolesFor(m.id)),
    {
      id: 'e1-senior-cashier',
      merchantId: 'e1',
      name: 'Старший кассир',
      system: null,
      permissions: ['termView', 'termManage', 'ops', 'export'],
    },
    {
      id: 'e1-branch-admin',
      merchantId: 'e1',
      name: 'Администратор филиала',
      system: null,
      permissions: ['branches', 'termView', 'termManage', 'ops'],
    },
  ];

  const member = (
    id: string,
    merchantId: string,
    name: string,
    phone: string,
    roleId: string,
    scope: MemberRecord['scope'],
    extra: Partial<MemberRecord> = {},
  ): MemberRecord => ({
    id,
    merchantId,
    userId: null,
    name,
    phone,
    roleId,
    scope,
    status: 'active',
    invitedAt: null,
    inviteToken: null,
    ...extra,
  });

  const members: MemberRecord[] = [
    member('mb1', 'e1', OWNER, '998901234567', 'e1-owner', 'all', { userId: 'u1' }),
    member('mb2', 'e1', 'Юсупова Д.', '998935551234', 'e1-accountant', 'all', { userId: 'u2' }),
    member('mb3', 'e1', 'Норова М.', '998944445566', 'e1-senior-cashier', ['b1', 'b2'], { userId: 'u4' }),
    member('mb4', 'e1', 'Рахимов С.', '998971112233', 'e1-cashier', ['b1'], { userId: 'u3' }),
    member('mb9', 'e1', 'Ходжаева Н.', '998977003311', 'e1-branch-admin', ['b5'], { userId: 'u5' }),
    member('mb10', 'e1', 'Алимова Ш.', '998946667788', 'e1-cashier', ['b4'], { userId: 'u6' }),
    member('mb5', 'e1', 'Ли А.', '998909998877', 'e1-manager', ['b2', 'b3'], {
      status: 'blocked',
      invitedAt: ago(70, 'day'),
    }),
    member('mb6', 'e1', 'Турсунова Г.', '998931234400', 'e1-cashier', ['b2'], {
      status: 'invited',
      invitedAt: ago(5, 'hour'),
      inviteToken: 'INV-7731',
    }),
    member('mb11', 'e1', 'Эргашев Б.', '998905556070', 'e1-cashier', ['b5'], {
      status: 'expired',
      invitedAt: ago(5, 'day'),
      inviteToken: 'INV-6620',
    }),
    member('mb7', 'e2', OWNER, '998901234567', 'e2-owner', 'all', { userId: 'u1' }),
    member('mb8', 'e3', OWNER, '998901234567', 'e3-accountant', 'all', { userId: 'u1' }),
  ];

  const branches: BranchSeed[] = [
    branch(
      'e1',
      'b1',
      'Пример Савдо — Чиланзар',
      'Бунёдкор, 5',
      ['ул. Бунёдкор, 5', 'chilanzar'],
      [41.2856, 69.2034],
      {
        phone: '998712001010',
        description: 'Электроника и бытовая техника. Вход с улицы, парковка у входа.',
        hours: hours('10:00–21:00'),
        photos: photos('b1', 'oor'),
      },
    ),
    branch(
      'e1',
      'b2',
      'Пример Савдо — Юнусабад',
      'Амира Темура, 88',
      ['пр. Амира Темура, 88', 'yunusabad'],
      [41.3402, 69.2851],
      {
        phone: '998712001020',
        hours: hours('09:00–20:00', '10:00–18:00', 'off'),
        photos: photos('b2', 'oo'),
      },
    ),
    branch(
      'e1',
      'b3',
      'Savdo Market Sergeli',
      'Янги Сергели, 3',
      ['ул. Янги Сергели, 3', 'sergeli'],
      [41.2252, 69.2215],
      {
        hours: hours(''),
        photos: photos('b3', 'x'),
      },
    ),
    branch(
      'e1',
      'b4',
      'Пример Савдо — Мирзо Улугбек',
      'Буюк Ипак Йули, 154',
      ['ул. Буюк Ипак Йули, 154', 'mirzo_ulugbek'],
      [41.3256, 69.3348],
      {
        phone: '998712001040',
        photos: photos('b4', 'ooor'),
      },
    ),
    branch(
      'e1',
      'b5',
      'Пример Савдо — Samarqand Darvoza',
      'Samarqand Darvoza',
      ['ТРЦ Samarqand Darvoza, ул. Корасарой, 1', 'shaykhantakhur'],
      [41.3168, 69.2299],
      {
        phone: '998712001050',
        description: 'ТРЦ, 2 этаж, рядом с фуд-кортом.',
        hours: hours('10:00–22:00'),
        photos: photos('b5', 'oooooo'),
      },
    ),
    branch(
      'e1',
      'b6',
      'Пример Савдо — Яккасарай',
      'Шота Руставели, 41',
      ['ул. Шота Руставели, 41', 'yakkasaray'],
      [41.2847, 69.2563],
      {
        hours: hours('09:00–19:00', '09:00–17:00', 'off'),
      },
    ),
    branch(
      'e1',
      'b7',
      'Пример Савдо — Чорсу',
      'Чорсу, 12',
      ['пл. Чорсу, 12', 'shaykhantakhur'],
      [41.3264, 69.2364],
      {
        photos: photos('b7', 'o'),
        archived: true,
      },
    ),
    branch(
      'e3',
      'b20',
      'Karimov Trade — Мебель',
      'Мукими, 64',
      ['ул. Мукими, 64', 'yakkasaray'],
      [41.2911, 69.2411],
      {
        hours: hours('09:00–19:00', '09:00–17:00', 'off'),
        photos: photos('b20', 'oo'),
      },
    ),
  ];

  const e1Terminals: TerminalSeed[] = [
    {
      tid: '10000101',
      name: 'Касса 1',
      model: PAX_A920,
      bank: IPOTEKA,
      branchId: 'b1',
      address: 'ул. Бунёдкор, 5',
      uzcard: 150,
      islamic: { days: 45, terms: [6] },
    },
    {
      tid: '10000102',
      name: 'Касса 2 · у входа',
      model: PAX_A920,
      bank: IPOTEKA,
      branchId: 'b1',
      address: 'ул. Бунёдкор, 5',
      uzcard: 150,
      islamic: { days: 45, terms: [6, 12] },
    },
    {
      tid: '10000103',
      model: VERIFONE,
      bank: IPOTEKA,
      branchId: 'b1',
      address: 'ул. Бунёдкор, 5',
      uzcard: 70,
    },
    {
      tid: '10000201',
      name: 'Основная касса',
      model: INGENICO,
      bank: KAPITAL,
      branchId: 'b2',
      address: 'пр. Амира Темура, 88',
      uzcard: 140,
      islamic: { days: 30, terms: [] },
    },
    {
      tid: '10000202',
      model: INGENICO,
      bank: KAPITAL,
      branchId: 'b2',
      address: 'пр. Амира Темура, 88',
      uzcard: { status: 'error', reason: 'processing_timeout', updatedAt: dayAt(5, '15:02') },
      extraHistory: [
        [6, 'connect', { product: 'uzcard' }, OWNER],
        [6, 'timeout', { product: 'uzcard' }],
        [5, 'retry', { product: 'uzcard' }, 'Норова М.'],
        [5, 'timeout', { product: 'uzcard' }],
      ],
    },
    {
      tid: '10000203',
      model: PAX_S300,
      bank: KAPITAL,
      branchId: 'b2',
      address: 'пр. Амира Темура, 88',
      uzcard: 95,
    },
    {
      tid: '10000301',
      model: PAX_S300,
      bank: IPOTEKA,
      branchId: 'b3',
      address: 'ул. Янги Сергели, 3',
      uzcard: 110,
    },
    {
      tid: '10000302',
      model: PAX_S300,
      bank: IPOTEKA,
      branchId: 'b3',
      address: 'ул. Янги Сергели, 3',
      mcc: '7995',
      uzcard: {
        status: 'rejected',
        reason: 'mcc_not_allowed',
        reasonParams: { mcc: '7995' },
        updatedAt: dayAt(110, '11:20'),
      },
      extraHistory: [
        [111, 'connect', { product: 'uzcard' }, OWNER],
        [110, 'rejected', { product: 'uzcard', mcc: '7995' }],
      ],
    },
    {
      tid: '10000401',
      model: PAX_A920,
      bank: HAMKOR,
      branchId: 'b4',
      address: 'ул. Буюк Ипак Йули, 154',
      uzcard: 85,
      islamic: { days: 20, terms: [12] },
    },
    {
      tid: '10000403',
      model: VERIFONE,
      bank: HAMKOR,
      branchId: 'b4',
      address: 'ул. Буюк Ипак Йули, 154',
      uzcard: 85,
    },
    {
      tid: '10000601',
      model: PAX_A920,
      bank: IPOTEKA,
      branchId: 'b5',
      address: 'ул. Корасарой, 1',
      uzcard: 60,
      islamic: { days: 18, terms: [6] },
    },
    {
      tid: '10000603',
      model: PAX_A920,
      bank: IPOTEKA,
      branchId: 'b5',
      address: 'ул. Корасарой, 1',
      uzcard: 60,
    },
    {
      tid: '10000605',
      model: INGENICO,
      bank: KAPITAL,
      branchId: 'b5',
      address: 'ул. Корасарой, 1',
      uzcard: 33,
    },
    {
      tid: '10000701',
      model: PAX_S300,
      bank: HAMKOR,
      branchId: 'b6',
      address: 'ул. Шота Руставели, 41',
      uzcard: { status: 'pending', reason: null, updatedAt: at(25, 'minute') },
      extraHistory: [[0, 'connect', { product: 'uzcard' }, OWNER]],
    },
    { tid: '10000703', model: PAX_A920, bank: HAMKOR, branchId: 'b6', address: 'ул. Шота Руставели, 41' },
  ];

  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name;

  const terminals: StoredTerminal[] = [
    ...e1Terminals.map((t) => terminal('e1', t, branchName(t.branchId))),
    ...[
      { tid: '20000101', model: PAX_A920, bank: IPOTEKA, address: 'ул. Нукус, 21' },
      { tid: '20000103', model: PAX_A920, bank: IPOTEKA, address: 'ул. Нукус, 21' },
      { tid: '20000201', model: PAX_S300, bank: KAPITAL, address: 'ул. Шота Руставели, 40' },
      { tid: '20000301', model: VERIFONE, bank: HAMKOR, address: 'ул. Мукими, 7' },
    ].map((t) => terminal('e2', { ...t, branchId: null })),
    ...(
      [
        {
          tid: '30000101',
          model: PAX_A920,
          bank: KAPITAL,
          branchId: 'b20',
          address: 'ул. Мукими, 64',
          uzcard: 200,
          islamic: { days: 150, terms: [6] },
        },
        {
          tid: '30000103',
          model: PAX_S300,
          bank: KAPITAL,
          branchId: 'b20',
          address: 'ул. Мукими, 64',
          uzcard: 120,
        },
      ] satisfies TerminalSeed[]
    ).map((t) => terminal('e3', t, branchName(t.branchId))),
  ];

  /** Terminals the acquirer registered on the INN that the merchant has not taken in yet. */
  const newTerminals = ['10000801', '10000803'].map((tid) => ({
    merchantId: 'e1',
    tid,
    mid: `9000${tid.slice(-5)}`,
    model: PAX_A920,
    acquirerBank: IPOTEKA,
    address: 'ул. Юнусабад, 19',
  }));

  const offer = (
    id: string,
    document: OfferRecord['document'],
    version: string,
    from: number,
  ): Omit<OfferRecord, 'state' | 'signedAt' | 'docNumber'> => ({
    id,
    document,
    version,
    effectiveFrom: ago(from, 'day'),
    signDeadline: null,
    changes: [],
  });

  const offers = [
    offer('of-platform-1.0', 'platform', '1.0', 400),
    offer('of-uzcard-1.0', 'uzcard', '1.0', 400),
    {
      ...offer('of-uzcard-1.1', 'uzcard', '1.1', 21),
      signDeadline: at(9, 'day'),
      changes: [
        {
          clause: '4.2',
          title: 'Срок выплаты',
          text: 'Выплата эквайером — не позднее следующего банковского дня.',
        },
        {
          clause: '7.1',
          title: 'Возвраты',
          text: 'Возврат покупки в рассрочку оформляется только на терминале.',
        },
      ],
    },
    offer('of-islamic-1.0', 'islamic', '1.0', 400),
  ];

  const signatures = [
    {
      merchantId: 'e1',
      offerId: 'of-platform-1.0',
      signedAt: dayAt(160, '11:42'),
      docNumber: 'MP-2506-004511',
    },
    {
      merchantId: 'e1',
      offerId: 'of-uzcard-1.0',
      signedAt: dayAt(160, '11:42'),
      docNumber: 'MP-2506-004512',
    },
    {
      merchantId: 'e1',
      offerId: 'of-islamic-1.0',
      signedAt: dayAt(46, '16:10'),
      docNumber: 'MP-1710-007733',
    },
    // e2 registered yesterday: only the platform offer — product offers are signed on first connection
    { merchantId: 'e2', offerId: 'of-platform-1.0', signedAt: ago(1, 'day'), docNumber: 'MP-0112-009120' },
    { merchantId: 'e3', offerId: 'of-platform-1.0', signedAt: ago(300, 'day'), docNumber: 'MP-0702-000877' },
    { merchantId: 'e3', offerId: 'of-uzcard-1.1', signedAt: ago(10, 'day'), docNumber: 'MP-2211-008800' },
    { merchantId: 'e3', offerId: 'of-islamic-1.0', signedAt: ago(150, 'day'), docNumber: 'MP-0507-003310' },
  ];

  const signLog: { id: string; merchantId: string; at: ISODate; items: string[]; signer: string }[] = (
    [
      [160, '11:42', ['Оферта платформы v1.0', 'Оферта «UzCard BNPL» v1.0']],
      [151, '10:15', ['Подключение «UzCard BNPL»: 10000101, 10000102']],
      [141, '12:30', ['Подключение «UzCard BNPL»: 10000201']],
      [111, '15:05', ['Подключение «UzCard BNPL»: 10000301, 10000302']],
      [86, '09:50', ['Подключение «UzCard BNPL»: 10000401, 10000403']],
      [71, '14:20', ['Подключение «UzCard BNPL»: 10000103']],
      [61, '11:05', ['Подключение «UzCard BNPL»: 10000601, 10000603']],
      [
        46,
        '16:10',
        ['Оферта «Исламская рассрочка» v1.0', 'Подключение «Исламская рассрочка»: 10000101, 10000102'],
      ],
      [31, '10:40', ['Подключение «Исламская рассрочка»: 10000201', 'Условие 12 мес.: 10000102']],
      [19, '13:25', ['Подключение «Исламская рассрочка»: 10000401, 10000601']],
      [0, '09:20', ['Подключение «UzCard BNPL»: 10000701']],
    ] satisfies [number, string, string[]][]
  ).map(([days, time, items], i) => ({
    id: `sl-seed-${i + 1}`,
    merchantId: 'e1',
    at: dayAt(days, time),
    items: [...items],
    signer: OWNER,
  }));

  const notifications: (MerchantNotification & { merchantId: string })[] = [
    ...(
      [
        ['n1', 'terminal_error', 5, { tid: '10000202' }, '/cabinet/terminals?tid=10000202', 'action'],
        ['n2', 'new_terminals', 2, { count: '2' }, '/cabinet/terminals?new=1', 'action'],
        [
          'n3',
          'offer_new_version',
          21,
          { version: '1.1' },
          '/cabinet/documents?offer=of-uzcard-1.1',
          'action',
        ],
        ['n4', 'branch_unpublished', 9, { branch: 'Savdo Market Sergeli' }, '/cabinet/branches/b3', 'unread'],
        ['n5', 'photo_rejected', 12, { branch: 'Savdo Market Sergeli' }, '/cabinet/branches/b3', 'unread'],
        ['n6', 'terminal_active', 18, { tid: '10000601' }, '/cabinet/terminals?tid=10000601', 'read'],
        ['n8', 'terminal_active', 14, { tid: '10000403' }, '/cabinet/terminals?tid=10000403', 'unread'],
        ['n9', 'terminal_active', 30, { tid: '10000201' }, '/cabinet/terminals?tid=10000201', 'read'],
        ['n10', 'photo_rejected', 24, { branch: 'Пример Савдо — Чиланзар' }, '/cabinet/branches/b1', 'read'],
      ] satisfies NotificationSeed[]
    ).map((n) => notification('e1', n)),
    notification('e2', [
      'n20',
      'new_terminals',
      0,
      { count: '4' },
      '/cabinet/branches/new?preselect=unbound',
      'unread',
    ]),
    notification('e3', ['n30', 'terminal_active', 120, { tid: '30000103' }, null, 'read']),
  ];

  return {
    users,
    merchants,
    roles,
    members,
    branches,
    terminals,
    newTerminals,
    offers,
    signatures,
    notifications,
    signLog,
    support: { phone: '+998 71 200 00 00', hours: '9:00–21:00', telegram: '@uzcard_merchant' },
  };
}

export type CoreDb = ReturnType<typeof createCoreSeed>;
