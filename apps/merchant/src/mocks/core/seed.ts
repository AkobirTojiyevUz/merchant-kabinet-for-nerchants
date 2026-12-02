import dayjs from 'dayjs';
import type { MerchantProfile } from '@/features/profile/api';
import type { ISODate, Me, Permission, SystemRole } from '@/shared/types/domain';
import type {
  Branch,
  MerchantNotification,
  OfferRecord,
  Terminal,
  TerminalProduct,
} from '@/shared/types/entities';

const at = (amount: number, unit: dayjs.ManipulateType) => dayjs().add(amount, unit).toISOString();
const ago = (amount: number, unit: dayjs.ManipulateType) => at(-amount, unit);

export const DEMO_PASSWORD = 'Merchant-2026';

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

const active = (since: number): TerminalProduct => ({
  status: 'active',
  reason: null,
  updatedAt: ago(since, 'day'),
});

const terminal = (
  merchantId: string,
  tid: string,
  extra: Partial<StoredTerminal> & Pick<StoredTerminal, 'model' | 'acquirerBank' | 'address'>,
): StoredTerminal => ({
  merchantId,
  tid,
  mid: `9000${tid.slice(-5)}`,
  mcc: '5732',
  branchId: null,
  products: { uzcard: null, islamic: null },
  history: [{ at: ago(60, 'day'), text: 'synced', actor: null }],
  ...extra,
});

const IPOTEKA = 'Ипотека банк';
const KAPITAL = 'Капиталбанк';

export function createCoreSeed() {
  const users: UserRecord[] = [
    {
      id: 'u1',
      fullName: 'Каримов Алишер Бахромович',
      shortName: 'Каримов А. Б.',
      phone: '998901234567',
      login: 'a.karimov',
      email: 'a.karimov@primer.uz',
      password: DEMO_PASSWORD,
      twoFactor: true,
      failedLogins: 0,
      lockedUntil: null,
    },
    {
      id: 'u2',
      fullName: 'Юсупова Дилноза',
      shortName: 'Юсупова Д.',
      phone: '998935551234',
      login: 'd.yusupova',
      email: null,
      password: DEMO_PASSWORD,
      twoFactor: false,
      failedLogins: 0,
      lockedUntil: null,
    },
    {
      id: 'u3',
      fullName: 'Рахимов Санжар',
      shortName: 'Рахимов С.',
      phone: '998971112233',
      login: 's.rakhimov',
      email: null,
      password: DEMO_PASSWORD,
      twoFactor: false,
      failedLogins: 0,
      lockedUntil: null,
    },
    {
      id: 'u4',
      fullName: 'Норова Мадина',
      shortName: 'Норова М.',
      phone: '998944445566',
      login: 'm.norova',
      email: null,
      password: DEMO_PASSWORD,
      twoFactor: false,
      failedLogins: 0,
      lockedUntil: null,
    },
  ];

  const merchants: MerchantRecord[] = [
    {
      id: 'e1',
      legalName: 'ООО «Пример Савдо»',
      inn: '301234567',
      tradeName: 'Пример Савдо',
      category: 'electronics',
      site: 'primer-savdo.uz',
      email: 'a.karimov@primer.uz',
      phone: '998901234567',
      logo: { status: 'review', url: null },
      status: 'active',
      block: null,
      registeredAt: ago(120, 'day'),
    },
    {
      id: 'e2',
      legalName: 'ООО «Пример Логистик»',
      inn: '304876543',
      tradeName: 'Пример Логистик',
      category: 'electronics',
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
      legalName: 'ЧП «Karimov Trade»',
      inn: '309112233',
      tradeName: 'Karimov Trade',
      category: 'furniture',
      site: null,
      email: null,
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
  ];

  const members: MemberRecord[] = [
    {
      id: 'mb1',
      merchantId: 'e1',
      userId: 'u1',
      name: 'Каримов А. Б.',
      phone: '998901234567',
      roleId: 'e1-owner',
      scope: 'all',
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
    {
      id: 'mb2',
      merchantId: 'e1',
      userId: 'u2',
      name: 'Юсупова Д.',
      phone: '998935551234',
      roleId: 'e1-accountant',
      scope: 'all',
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
    {
      id: 'mb3',
      merchantId: 'e1',
      userId: 'u4',
      name: 'Норова М.',
      phone: '998944445566',
      roleId: 'e1-senior-cashier',
      scope: ['b1', 'b2'],
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
    {
      id: 'mb4',
      merchantId: 'e1',
      userId: 'u3',
      name: 'Рахимов С.',
      phone: '998971112233',
      roleId: 'e1-cashier',
      scope: ['b1'],
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
    {
      id: 'mb5',
      merchantId: 'e1',
      userId: null,
      name: 'Ли А.',
      phone: '998909998877',
      roleId: 'e1-manager',
      scope: ['b2', 'b3'],
      status: 'blocked',
      invitedAt: ago(40, 'day'),
      inviteToken: null,
    },
    {
      id: 'mb6',
      merchantId: 'e1',
      userId: null,
      name: 'Турсунова Г.',
      phone: '998931234400',
      roleId: 'e1-cashier',
      scope: ['b2'],
      status: 'invited',
      invitedAt: ago(5, 'hour'),
      inviteToken: 'INV-7731',
    },
    {
      id: 'mb7',
      merchantId: 'e2',
      userId: 'u1',
      name: 'Каримов А. Б.',
      phone: '998901234567',
      roleId: 'e2-owner',
      scope: 'all',
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
    {
      id: 'mb8',
      merchantId: 'e3',
      userId: 'u1',
      name: 'Каримов А. Б.',
      phone: '998901234567',
      roleId: 'e3-accountant',
      scope: 'all',
      status: 'active',
      invitedAt: null,
      inviteToken: null,
    },
  ];

  const hours = (weekdays: string, saturday: string, sunday: string) => ({ weekdays, saturday, sunday });

  const branches: (Omit<Branch, 'publication' | 'terminalIds'> & { merchantId: string })[] = [
    {
      merchantId: 'e1',
      id: 'b1',
      name: 'Пример Савдо — Чиланзар',
      shortName: 'Бунёдкор, 5',
      city: 'Ташкент',
      address: 'ул. Бунёдкор, 5',
      phone: '998712001010',
      description: null,
      hours: hours('10:00–21:00', '10:00–21:00', '10:00–21:00'),
      location: { lat: 41.2856, lng: 69.2034 },
      photos: [
        { id: 'p1', url: null, label: 'Фасад', status: 'ok' },
        { id: 'p2', url: null, label: 'Зал', status: 'ok' },
        { id: 'p3', url: null, label: 'Касса', status: 'review' },
      ],
      archived: false,
    },
    {
      merchantId: 'e1',
      id: 'b2',
      name: 'Пример Савдо — Юнусабад',
      shortName: 'Амира Темура, 88',
      city: 'Ташкент',
      address: 'пр. Амира Темура, 88',
      phone: null,
      description: null,
      hours: hours('09:00–20:00', '09:00–20:00', 'off'),
      location: { lat: 41.3402, lng: 69.2851 },
      photos: [],
      archived: false,
    },
    {
      merchantId: 'e1',
      id: 'b3',
      name: 'Savdo Market Sergeli',
      shortName: 'Янги Сергели, 3',
      city: 'Ташкент',
      address: 'Янги Сергели, 3',
      phone: null,
      description: null,
      hours: hours('', '', ''),
      location: { lat: 41.2252, lng: 69.2215 },
      photos: [],
      archived: false,
    },
    {
      merchantId: 'e1',
      id: 'b4',
      name: 'Пример Савдо — Чорсу',
      shortName: 'Чорсу, 12',
      city: 'Ташкент',
      address: 'Чорсу, 12',
      phone: null,
      description: null,
      hours: hours('10:00–20:00', '10:00–20:00', 'off'),
      location: { lat: 41.3264, lng: 69.2364 },
      photos: [],
      archived: true,
    },
    {
      merchantId: 'e3',
      id: 'b5',
      name: 'Karimov Trade — Мебель',
      shortName: 'Мукими, 64',
      city: 'Ташкент',
      address: 'ул. Мукими, 64',
      phone: null,
      description: null,
      hours: hours('09:00–19:00', '09:00–17:00', 'off'),
      location: { lat: 41.2911, lng: 69.2411 },
      photos: [],
      archived: false,
    },
  ];

  const terminals: StoredTerminal[] = [
    terminal('e1', '10000101', {
      model: 'PAX A920',
      acquirerBank: IPOTEKA,
      address: 'ул. Бунёдкор, 5',
      branchId: 'b1',
      products: { uzcard: active(90), islamic: null },
    }),
    terminal('e1', '10000102', {
      model: 'PAX A920',
      acquirerBank: IPOTEKA,
      address: 'ул. Бунёдкор, 5',
      branchId: 'b1',
      products: { uzcard: active(90), islamic: null },
    }),
    terminal('e1', '10000201', {
      model: 'Ingenico Move/5000',
      acquirerBank: KAPITAL,
      address: 'пр. Амира Темура, 88',
      branchId: 'b2',
      products: { uzcard: active(80), islamic: null },
    }),
    terminal('e1', '10000202', {
      model: 'Ingenico Move/5000',
      acquirerBank: KAPITAL,
      address: 'пр. Амира Темура, 88',
      branchId: 'b2',
      products: {
        uzcard: { status: 'error', reason: 'processing_timeout', updatedAt: ago(5, 'day') },
        islamic: null,
      },
    }),
    terminal('e1', '10000301', {
      model: 'PAX S300',
      acquirerBank: IPOTEKA,
      address: 'Янги Сергели, 3',
      branchId: 'b3',
      products: { uzcard: active(60), islamic: null },
    }),
    terminal('e1', '10000302', {
      model: 'PAX S300',
      acquirerBank: IPOTEKA,
      address: 'Янги Сергели, 3',
      branchId: 'b3',
      mcc: '7995',
      products: {
        uzcard: {
          status: 'rejected',
          reason: 'mcc_not_allowed',
          reasonParams: { mcc: '7995' },
          updatedAt: ago(60, 'day'),
        },
        islamic: null,
      },
    }),
    terminal('e2', '20000101', { model: 'PAX A920', acquirerBank: IPOTEKA, address: 'ул. Нукус, 21' }),
    terminal('e2', '20000102', { model: 'PAX A920', acquirerBank: IPOTEKA, address: 'ул. Нукус, 21' }),
    terminal('e2', '20000201', {
      model: 'PAX S300',
      acquirerBank: KAPITAL,
      address: 'ул. Шота Руставели, 40',
    }),
    terminal('e3', '30000101', {
      model: 'PAX A920',
      acquirerBank: KAPITAL,
      address: 'ул. Мукими, 64',
      branchId: 'b5',
      products: {
        uzcard: active(200),
        islamic: {
          ...active(150),
          conditions: [
            { term: 3, source: 'default', status: 'active' },
            { term: 6, source: 'merchant', status: 'active' },
          ],
        },
      },
    }),
  ];

  /** Terminals the acquirer registered on the INN that the merchant has not taken in yet. */
  const newTerminals = [
    {
      merchantId: 'e1',
      tid: '10000501',
      mid: '900010501',
      model: 'PAX A920',
      acquirerBank: IPOTEKA,
      address: 'ул. Юнусабад, 19',
    },
    {
      merchantId: 'e1',
      tid: '10000502',
      mid: '900010502',
      model: 'PAX A920',
      acquirerBank: IPOTEKA,
      address: 'ул. Юнусабад, 19',
    },
  ];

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
    { merchantId: 'e1', offerId: 'of-platform-1.0', signedAt: ago(120, 'day'), docNumber: 'MP-0408-004511' },
    { merchantId: 'e1', offerId: 'of-uzcard-1.0', signedAt: ago(120, 'day'), docNumber: 'MP-0408-004512' },
    { merchantId: 'e2', offerId: 'of-platform-1.0', signedAt: ago(1, 'day'), docNumber: 'MP-0112-009120' },
    { merchantId: 'e2', offerId: 'of-uzcard-1.1', signedAt: ago(1, 'day'), docNumber: 'MP-0112-009121' },
    { merchantId: 'e3', offerId: 'of-platform-1.0', signedAt: ago(300, 'day'), docNumber: 'MP-0702-000877' },
    { merchantId: 'e3', offerId: 'of-uzcard-1.1', signedAt: ago(10, 'day'), docNumber: 'MP-2211-008800' },
    { merchantId: 'e3', offerId: 'of-islamic-1.0', signedAt: ago(150, 'day'), docNumber: 'MP-0507-003310' },
  ];

  const notifications: (MerchantNotification & { merchantId: string })[] = [
    {
      merchantId: 'e1',
      id: 'n1',
      type: 'terminal_error',
      actionable: true,
      read: false,
      createdAt: ago(5, 'day'),
      params: { tid: '10000202' },
      link: '/cabinet/terminals?tid=10000202',
    },
    {
      merchantId: 'e1',
      id: 'n2',
      type: 'offer_new_version',
      actionable: true,
      read: false,
      createdAt: ago(21, 'day'),
      params: { version: '1.1' },
      link: '/cabinet/documents',
    },
    {
      merchantId: 'e1',
      id: 'n3',
      type: 'new_terminals',
      actionable: true,
      read: false,
      createdAt: ago(2, 'day'),
      params: { count: '2' },
      link: '/cabinet/terminals?new=1',
    },
    {
      merchantId: 'e1',
      id: 'n4',
      type: 'branch_unpublished',
      actionable: false,
      read: true,
      createdAt: ago(9, 'day'),
      params: { branch: 'Savdo Market Sergeli' },
      link: '/cabinet/branches/b3',
    },
    {
      merchantId: 'e1',
      id: 'n5',
      type: 'terminal_active',
      actionable: false,
      read: true,
      createdAt: ago(60, 'day'),
      params: { tid: '10000301' },
      link: null,
    },
    {
      merchantId: 'e1',
      id: 'n6',
      type: 'photo_rejected',
      actionable: false,
      read: true,
      createdAt: ago(12, 'day'),
      params: { branch: 'Пример Савдо — Чиланзар' },
      link: '/cabinet/branches/b1',
    },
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
    signLog: [] as { id: string; merchantId: string; at: ISODate; items: string[]; signer: string }[],
    support: { phone: '+998 71 200 00 00', hours: '9:00–21:00', telegram: '@uzcard_merchant' },
  };
}

export type CoreDb = ReturnType<typeof createCoreSeed>;
