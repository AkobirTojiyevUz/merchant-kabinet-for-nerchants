import { createStore, fail, nextId, noContent, now, say } from '@uzcard/mock-kit';
import { checkPassword, maskPhone } from '@uzcard/ui';
import { HttpResponse } from 'msw';
import { meOf, secured } from '@/mocks/core/db';

interface SessionRecord {
  id: string;
  device: string;
  city: string;
  lastSeenAt: string;
  current: boolean;
}

interface AccountState {
  sessions: Record<string, SessionRecord[]>;
  lastLogin: Record<string, { at: string; city: string }>;
}

const store = createStore('uzcard-merchant.mock-account', (): AccountState => ({
  sessions: {},
  lastLogin: {},
}));

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/** Called by the sign-in mock: opens the current session and remembers the previous login. */
export function recordLogin(userId: string) {
  const previous = store.data.sessions[userId]?.find((s) => s.current);
  store.data.lastLogin[userId] = previous
    ? { at: previous.lastSeenAt, city: previous.city }
    : { at: hoursAgo(20), city: 'Ташкент' };
  const others = (
    store.data.sessions[userId] ?? [
      {
        id: nextId('s'),
        device: 'Safari · iPhone',
        city: 'Ташкент',
        lastSeenAt: hoursAgo(3),
        current: false,
      },
      {
        id: nextId('s'),
        device: 'Edge · Windows',
        city: 'Самарканд',
        lastSeenAt: hoursAgo(48),
        current: false,
      },
    ]
  ).map((s) => ({ ...s, current: false }));
  store.data.sessions[userId] = [
    { id: nextId('s'), device: 'Chrome · Windows', city: 'Ташкент', lastSeenAt: now(), current: true },
    ...others.slice(0, 3),
  ];
  store.persist();
}

function sessionsOf(userId: string) {
  if (!store.data.sessions[userId]) recordLogin(userId);
  return { sessions: store.data.sessions[userId], lastLogin: store.data.lastLogin[userId] ?? null };
}

export function revokeOtherSessions(userId: string) {
  store.data.sessions[userId] = sessionsOf(userId).sessions.filter((s) => s.current);
  store.persist();
}

const text = {
  invalidEmail: { ru: 'Проверьте адрес e-mail', uz: 'E-mail manzilini tekshiring' },
  wrongPassword: { ru: 'Текущий пароль неверный', uz: 'Joriy parol noto‘g‘ri' },
  samePassword: { ru: 'Новый пароль совпадает с текущим', uz: 'Yangi parol joriy parol bilan bir xil' },
  weakPassword: { ru: 'Пароль не соответствует требованиям', uz: 'Parol talablarga javob bermaydi' },
  invalidCode: { ru: 'Неверный код', uz: 'Kod noto‘g‘ri' },
};

export const accountHandlers = [
  secured.put('/me', null, async ({ request, user }) => {
    const { email } = (await request.json()) as { email: string | null };
    const value = email?.trim() || null;
    if (value && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value)) {
      return fail(422, 'invalid_email', say(request, text.invalidEmail));
    }
    user.email = value;
    return HttpResponse.json(meOf(user));
  }),

  secured.post('/me/password', null, async ({ request, user }) => {
    const { current, password } = (await request.json()) as { current: string; password: string };
    if (current !== user.password) return fail(400, 'wrong_password', say(request, text.wrongPassword));
    if (password === user.password) return fail(400, 'same_password', say(request, text.samePassword));
    if (!checkPassword(password, password).valid)
      return fail(422, 'weak_password', say(request, text.weakPassword));
    user.password = password;
    revokeOtherSessions(user.id);
    return noContent();
  }),

  secured.post('/me/2fa/otp', null, ({ user }) => HttpResponse.json({ maskedPhone: maskPhone(user.phone) })),

  secured.post('/me/2fa', null, async ({ request, user }) => {
    const { enabled, code } = (await request.json()) as { enabled: boolean; code: string };
    if (!/^\d{6}$/.test(code)) return fail(400, 'invalid_code', say(request, text.invalidCode));
    user.twoFactor = enabled;
    return HttpResponse.json(meOf(user));
  }),

  secured.get('/me/sessions', null, ({ user }) => HttpResponse.json(sessionsOf(user.id))),

  secured.delete('/me/sessions/others', null, ({ user }) => {
    revokeOtherSessions(user.id);
    return noContent();
  }),
];
