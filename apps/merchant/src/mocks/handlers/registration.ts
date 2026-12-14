import { createStore, fail, nextId, noContent, now, tokenFor } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import { tradeNameFrom } from '@/features/registration/lib/names';
import type {
  AgentPreparation,
  CompletePayload,
  KeyTag,
  ProcessingTerminal,
  RegistrationKind,
  RegistrationSession,
} from '@/features/registration/types';
import type { SystemRole } from '@/shared/types/domain';
import type { Hours } from '@/shared/types/entities';
import { db, open } from '../core/db';
import { authenticate } from '../eds';
import { selectableCategory } from './profile';

const IPOTEKA = 'Ипотека банк';
const KAPITAL = 'Капиталбанк';
const term = (tid: string, address: string, bank: string, eligible = true): ProcessingTerminal => ({
  tid,
  address,
  bank,
  eligible,
});

interface AgentBranch {
  address: string;
  district: string;
  location: { lat: number; lng: number };
  hours: Hours;
  tids: string[];
}

/** What processing and Uzcard already know about each demo INN. */
const PROFILES: Record<
  string,
  {
    tag?: KeyTag;
    terminals: ProcessingTerminal[];
    agent?: Omit<AgentPreparation, 'branches'>;
    /** Branches the agent filled in the draft; the first one is named after the brand. */
    agentBranches?: AgentBranch[];
    email?: string;
    /** Subcategory matching the MCC processing has for these terminals. */
    category?: string;
  }
> = {
  '301234567': {
    category: 'electronics.electronics',
    terminals: [
      term('10000101', 'Бунёдкор, 5', IPOTEKA),
      term('10000102', 'Бунёдкор, 5', IPOTEKA),
      term('10000201', 'Амира Темура, 88', KAPITAL),
      term('10000202', 'Амира Темура, 88', KAPITAL),
      term('10000301', 'Янги Сергели, 3', IPOTEKA),
      term('10000302', 'Янги Сергели, 3', IPOTEKA, false),
    ],
  },
  '301234568': {
    category: 'groceries.supermarkets',
    terminals: [
      term('60000101', 'Шайхантахур, 21', IPOTEKA),
      term('60000102', 'Шайхантахур, 21', IPOTEKA),
      term('60000201', 'Мирзо Улугбек, 45', KAPITAL),
      term('60000202', 'Мирзо Улугбек, 45', KAPITAL, false),
    ],
  },
  '305900114': {
    tag: 'agent',
    email: 'info@oilamebel.uz',
    category: 'home_and_garden.furniture',
    terminals: [
      term('40000101', 'Мирабад, 12', IPOTEKA),
      term('40000102', 'Мирабад, 12', IPOTEKA),
      term('40000201', 'Чиланзар, 7', KAPITAL),
    ],
    agent: {
      name: 'Азиз Тошматов',
      phone: '998905554433',
      linkValidTo: dayjs().add(24, 'day').toISOString(),
    },
    agentBranches: [
      {
        address: 'ул. Мирабад, 12',
        district: 'mirabad',
        location: { lat: 41.2995, lng: 69.2794 },
        hours: { weekdays: '10:00–20:00', saturday: '10:00–20:00', sunday: 'off' },
        tids: ['40000101', '40000102'],
      },
      {
        address: 'ул. Чиланзар, 7',
        district: 'chilanzar',
        location: { lat: 41.2789, lng: 69.2115 },
        hours: { weekdays: '09:00–19:00', saturday: '09:00–17:00', sunday: 'off' },
        tids: ['40000201'],
      },
    ],
  },
  '306111222': {
    tag: 'islamic',
    category: 'apparel.clothing',
    terminals: [
      term('50000101', 'Фергана, Мустакиллик, 4', KAPITAL),
      term('50000102', 'Фергана, Мустакиллик, 4', KAPITAL),
    ],
  },
  '309876543': { terminals: [] },
};

const ACQUIRERS = [IPOTEKA, KAPITAL, 'Хамкорбанк'];
const RESERVED_NAMES = ['Korzinka', 'Mediapark', 'Texnomart', 'Artel', 'Idea'];
const RESERVED_LOGINS = ['admin', 'director', 'uzcard', 'a.karimov1'];
const FETCH_MS = 2600;

type StoredSession = RegistrationSession & {
  certificateId: string;
  createdAt: string;
  phoneVerifiedFor: string | null;
};

interface RegistrationDb {
  sessions: Record<string, StoredSession>;
  callbacks: { storeName: string; phone: string; at: string }[];
}

const store = createStore<RegistrationDb>('uzcard-merchant.mock-registration.v2', () => ({
  sessions: {},
  callbacks: [],
}));
const state = store.data;

const normalize = (s: string) => tradeNameFrom(s).toLowerCase().replace(/\s+/g, ' ');

/** «Наименование компании» is unique across the platform; brands may repeat. */
const nameTaken = (name: string) =>
  [...RESERVED_NAMES, ...db.merchants.flatMap((m) => [m.companyName, m.legalName])].some(
    (n) => normalize(n) === normalize(name),
  );

const loginTaken = (login: string) =>
  [...RESERVED_LOGINS, ...db.users.map((u) => u.login)].includes(login.toLowerCase());

function kindFor(inn: string): RegistrationKind {
  if (db.merchants.some((m) => m.inn === inn)) return 'exists';
  const profile = PROFILES[inn];
  if (profile?.tag) return profile.tag;
  return profile && profile.terminals.length === 0 ? 'noTerminals' : profile ? 'new' : 'noTerminals';
}

/** Terminals arrive from processing a moment after the key is signed. */
function view(session: StoredSession): RegistrationSession {
  const { certificateId: _c, createdAt, phoneVerifiedFor: _p, ...rest } = session;
  const fetching = session.status === 'fetching' && dayjs().diff(createdAt, 'millisecond') < FETCH_MS;
  if (fetching) return { ...rest, terminals: null };
  if (session.status === 'fetching') session.status = 'data';
  return { ...rest, status: session.status };
}

const shortName = (full: string) => {
  const [surname, ...rest] = full.split(/\s+/);
  return [surname, rest.map((p) => `${p[0]}.`).join(' ')].filter(Boolean).join(' ');
};

function createMerchant(session: StoredSession, body: CompletePayload) {
  const merchantId = nextId('e');
  const userId = nextId('u');
  const legal = session.legalName;

  db.users.push({
    id: userId,
    fullName: session.head,
    shortName: session.headShort,
    phone: body.phone,
    login: body.login,
    email: body.email || null,
    password: body.password,
    twoFactor: false,
    failedLogins: 0,
    lockedUntil: null,
  });
  db.merchants.push({
    id: merchantId,
    companyName: body.name,
    preparedBy: session.agent?.name ?? null,
    legalName: legal,
    inn: session.inn,
    tradeName: body.brand,
    category: body.category,
    site: null,
    email: body.email || null,
    phone: body.phone,
    logo: { status: body.logoName ? 'review' : 'none', url: null },
    status: 'active',
    block: null,
    registeredAt: now(),
  });

  const roleSet: { system: SystemRole; permissions: (typeof db.roles)[number]['permissions'] }[] = [
    { system: 'owner', permissions: ['profile', 'branches', 'termView', 'termManage', 'ops', 'export'] },
    { system: 'manager', permissions: ['profile', 'branches', 'termView', 'termManage', 'ops', 'export'] },
    { system: 'accountant', permissions: ['termView', 'ops', 'export'] },
    { system: 'cashier', permissions: ['termView', 'ops'] },
  ];
  db.roles.push(
    ...roleSet.map(({ system, permissions }) => ({
      id: `${merchantId}-${system}`,
      merchantId,
      name: system,
      system,
      permissions,
    })),
  );

  db.members.push({
    id: nextId('mb'),
    merchantId,
    userId,
    name: session.headShort,
    phone: body.phone,
    roleId: `${merchantId}-owner`,
    scope: 'all',
    status: 'active',
    invitedAt: null,
    inviteToken: null,
  });
  // branches an agent prepared arrive ready: map point, hours and terminals attached, nothing connected
  const prepared = session.agent ? (PROFILES[session.inn]?.agentBranches ?? []) : [];
  const branchIds = prepared.map((b, i) => {
    const id = nextId('b');
    db.branches.push({
      merchantId,
      id,
      name: i === 0 ? body.brand : `${body.brand} — ${b.address.replace(/^ул\.\s*/, '')}`,
      shortName: b.address.replace(/^ул\.\s*/, ''),
      city: 'Ташкент',
      district: b.district,
      address: b.address,
      phone: null,
      description: null,
      hours: b.hours,
      location: b.location,
      photos: [],
      archived: false,
      hidden: false,
    });
    return id;
  });
  const branchOf = (tid: string) => branchIds[prepared.findIndex((b) => b.tids.includes(tid))] ?? null;
  const agentEvent = (branchId: string | null) =>
    branchId && session.agent
      ? [
          {
            at: now(),
            text: JSON.stringify({
              event: 'bound',
              params: { branch: db.branches.find((b) => b.id === branchId)!.name },
            }),
            actor: session.agent.name,
          },
        ]
      : [];

  db.terminals.push(
    ...(session.terminals ?? [])
      .filter((t) => t.eligible)
      .map((t) => ({
        merchantId,
        name: null,
        tid: t.tid,
        mid: `9000${t.tid.slice(-5)}`,
        model: 'PAX A920',
        acquirerBank: t.bank,
        address: t.address,
        mcc: '5732',
        branchId: branchOf(t.tid),
        products: { uzcard: null, islamic: null },
        history: [
          ...agentEvent(branchOf(t.tid)),
          { at: now(), text: JSON.stringify({ event: 'synced', params: {} }), actor: null },
        ],
      })),
  );

  const latest = (document: string) =>
    db.offers.filter((o) => o.document === document).sort((a, b) => b.version.localeCompare(a.version))[0];
  // the platform offer now; an existing Islamic installment client keeps its signed product offer
  const documents = ['platform', ...(session.kind === 'islamic' ? ['islamic'] : [])];
  db.signatures.push(
    ...documents.map((document) => ({
      merchantId,
      offerId: latest(document).id,
      signedAt: now(),
      docNumber: `MP-${dayjs().format('DDMM')}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`,
    })),
  );

  return userId;
}

const find = (id: string) => state.sessions[id];
const notFound = () => fail(404, 'session_not_found', 'Registration session not found');

export const registrationHandlers = [
  open.get('/tariffs/public', () =>
    HttpResponse.json({ ratePercent: 6, freeMonths: 3, terms: { pos: [3], qr: [6, 12] } }),
  ),

  open.get('/registration/key-tags', () =>
    HttpResponse.json(
      Object.fromEntries(Object.entries(PROFILES).flatMap(([inn, p]) => (p.tag ? [[inn, p.tag]] : []))),
    ),
  ),

  open.post('/callback-requests', async ({ request }) => {
    const body = (await request.json()) as { storeName: string; phone: string };
    if (!body.storeName?.trim() || body.phone.replace(/\D/g, '').length !== 12) {
      return fail(422, 'invalid', 'Store name and phone are required');
    }
    state.callbacks.push({ ...body, at: now() });
    store.persist();
    return new HttpResponse(null, { status: 201 });
  }),

  open.post('/registration/sessions', async ({ request }) => {
    const { pkcs7 } = (await request.json()) as { pkcs7: string };
    const auth = authenticate(pkcs7);
    if (auth.status !== 1)
      return fail(401, 'invalid_signature', 'Signature check failed', { status: auth.status });
    const cert = auth.certificate;
    if (dayjs(cert.validTo).isBefore(dayjs())) return fail(422, 'certificate_expired', 'Certificate expired');
    if (!cert.inn || !cert.orgName) return fail(422, 'not_organisation', 'Organisation key required');

    const kind = kindFor(cert.inn);
    const profile = PROFILES[cert.inn];
    const agent =
      kind === 'agent' && profile?.agent
        ? { ...profile.agent, branches: profile.agentBranches?.length ?? 0 }
        : null;
    const name = tradeNameFrom(cert.orgName);
    const session: StoredSession = {
      id: nextId('rs'),
      status: 'fetching',
      kind,
      inn: cert.inn,
      legalName: cert.orgName,
      head: cert.holder,
      headShort: shortName(cert.holder),
      terminals: profile?.terminals ?? [],
      acquirers: ACQUIRERS,
      prefill: {
        name,
        brand: name,
        phone: { agent: '998901114455', islamic: '998977001122' }[kind as string] ?? '',
        phoneVerified: kind === 'agent' || kind === 'islamic',
        email: profile?.email ?? '',
        login: '',
        logoLabel: agent ? 'OM' : null,
        category: profile?.category ?? '',
      },
      agent,
      registeredAt: null,
      certificateId: cert.id,
      createdAt: now(),
      phoneVerifiedFor: null,
    };
    state.sessions[session.id] = session;
    store.persist();
    return HttpResponse.json(view(session), { status: 201 });
  }),

  open.get<{ id: string }>('/registration/sessions/:id', ({ params }) => {
    const session = find(params.id);
    if (!session) return notFound();
    const result = view(session);
    store.persist();
    return HttpResponse.json(result);
  }),

  open.get('/registration/name-availability', ({ request }) => {
    const name = new URL(request.url).searchParams.get('name') ?? '';
    return HttpResponse.json({ available: !nameTaken(name) });
  }),

  open.get('/registration/login-availability', ({ request }) => {
    const login = new URL(request.url).searchParams.get('login') ?? '';
    return HttpResponse.json({ available: !loginTaken(login) });
  }),

  open.post<{ id: string }>('/registration/sessions/:id/otp/send', async ({ params, request }) => {
    const session = find(params.id);
    if (!session) return notFound();
    const { phone } = (await request.json()) as { phone: string };
    if (phone.replace(/\D/g, '').length !== 12) return fail(422, 'invalid_phone', 'Invalid phone');
    return noContent();
  }),

  open.post<{ id: string }>('/registration/sessions/:id/otp/verify', async ({ params, request }) => {
    const session = find(params.id);
    if (!session) return notFound();
    const { phone, code } = (await request.json()) as { phone: string; code: string };
    if (!/^\d{6}$/.test(code)) return fail(422, 'invalid_code', 'Invalid code');
    session.phoneVerifiedFor = phone.replace(/\D/g, '');
    store.persist();
    return noContent();
  }),

  open.post<{ id: string }>('/registration/sessions/:id/complete', async ({ params, request }) => {
    const session = find(params.id);
    if (!session) return notFound();
    if (session.status !== 'data' || session.kind === 'exists')
      return fail(409, 'invalid_state', 'Session is not ready');
    if (db.merchants.some((m) => m.inn === session.inn))
      return fail(409, 'inn_exists', 'INN already registered');

    const body = (await request.json()) as CompletePayload;
    const phone = body.phone.replace(/\D/g, '');
    const prefilled = session.prefill.phoneVerified;
    if (!prefilled && session.phoneVerifiedFor !== phone)
      return fail(422, 'phone_not_verified', 'Phone not verified');
    if (session.kind !== 'islamic') {
      if (nameTaken(body.name)) return fail(409, 'name_taken', 'Name is taken');
      if (!body.brand?.trim()) return fail(422, 'brand_required', 'Trade name is required');
      if (loginTaken(body.login)) return fail(409, 'login_taken', 'Login is taken');
    }
    if (!selectableCategory(body.category))
      return fail(422, 'invalid_category', 'Unknown or closed category');
    if (!body.platformOfferAccepted)
      return fail(422, 'offer_not_accepted', 'The platform offer must be accepted');

    const userId = createMerchant(session, { ...body, brand: body.brand?.trim() || body.name, phone });
    session.status = 'registered';
    session.registeredAt = now();
    store.persist();
    return HttpResponse.json({ token: tokenFor(userId) });
  }),

  open.post<{ id: string }>('/registration/sessions/:id/decline', ({ params }) => {
    const session = find(params.id);
    if (!session) return notFound();
    session.status = 'declined';
    store.persist();
    return noContent();
  }),
];
