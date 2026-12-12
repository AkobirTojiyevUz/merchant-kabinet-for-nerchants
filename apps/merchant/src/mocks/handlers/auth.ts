import { fail, nextId, noContent, say, tokenFor } from '@uzcard/mock-kit';
import { checkPassword, maskPhone, normalizePhone } from '@uzcard/ui';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import { db, merchantById, open, secured } from '@/mocks/core/db';
import type { UserRecord } from '@/mocks/core/seed';
import { authenticate } from '../eds';
import { recordLogin, revokeOtherSessions } from './account';

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const INVITE_HOURS = 72;
const LOGIN_PATTERN = /^[a-z0-9][a-z0-9.-]{3,31}$/;
const CODE_PATTERN = /^\d{6}$/;

/** Pending second factors: challenge id → user, valid for 5 minutes. */
const challenges = new Map<string, { userId: string; expiresAt: number }>();

const text = {
  invalid: { ru: 'Неверный логин или пароль', uz: 'Login yoki parol noto‘g‘ri' },
  locked: { ru: 'Вход временно заблокирован', uz: 'Kirish vaqtincha bloklangan' },
  invalidCode: { ru: 'Неверный код', uz: 'Kod noto‘g‘ri' },
  expired: { ru: 'Время на ввод кода истекло', uz: 'Kod muddati tugadi' },
  weak: { ru: 'Пароль не соответствует требованиям', uz: 'Parol talablarga javob bermaydi' },
  loginInvalid: { ru: 'Логин в неверном формате', uz: 'Login formati noto‘g‘ri' },
  loginTaken: { ru: 'Логин уже занят', uz: 'Login band' },
  inviteMissing: { ru: 'Приглашение не найдено', uz: 'Taklif topilmadi' },
  inviteExpired: { ru: 'Срок приглашения истёк', uz: 'Taklif muddati tugagan' },
  edsRejected: { ru: 'Подпись не прошла проверку', uz: 'Imzo tekshiruvdan o‘tmadi' },
  edsNotLinked: { ru: 'Ключ не привязан к учётной записи', uz: 'Kalit hisobga bog‘lanmagan' },
};

function findByIdentifier(identifier: string): UserRecord | undefined {
  if (/[a-z]/i.test(identifier)) return db.users.find((u) => u.login === identifier.toLowerCase());
  const digits = normalizePhone(identifier);
  const phone = digits.length === 9 ? `998${digits}` : digits;
  return db.users.find((u) => u.phone === phone);
}

function signedIn(user: UserRecord) {
  user.failedLogins = 0;
  user.lockedUntil = null;
  recordLogin(user.id);
  return HttpResponse.json({ next: 'done', token: tokenFor(user.id) });
}

const CYRILLIC: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ы: 'i',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o',
  ғ: 'g',
  қ: 'q',
  ҳ: 'h',
  ъ: '',
  ь: '',
};

/** «Турсунова Г.» → "g.tursunova" */
function suggestLogin(name: string) {
  const latin = (s: string) =>
    [...s.toLowerCase()]
      .map((c) => CYRILLIC[c] ?? c)
      .join('')
      .replace(/[^a-z0-9.-]/g, '');
  const [surname = '', given = ''] = name.split(/\s+/);
  const login = `${latin(given).charAt(0)}.${latin(surname)}`;
  return LOGIN_PATTERN.test(login) ? login : latin(surname) || 'employee';
}

function inviteOf(token: string) {
  const member = db.members.find((m) => m.inviteToken === token);
  if (!member) return { member: null, expiresAt: null };
  return { member, expiresAt: dayjs(member.invitedAt).add(INVITE_HOURS, 'hour') };
}

export const authHandlers = [
  open.post('/auth/login', async ({ request }) => {
    const { identifier, password } = (await request.json()) as { identifier: string; password: string };
    const user = findByIdentifier(identifier.trim());

    if (user?.lockedUntil && dayjs(user.lockedUntil).isAfter(dayjs())) {
      return fail(423, 'locked', say(request, text.locked), { lockedUntil: user.lockedUntil });
    }
    if (!user || user.password !== password) {
      if (!user)
        return fail(401, 'invalid_credentials', say(request, text.invalid), {
          attemptsLeft: MAX_ATTEMPTS - 1,
        });
      user.failedLogins += 1;
      if (user.failedLogins >= MAX_ATTEMPTS) {
        user.lockedUntil = dayjs().add(LOCK_MINUTES, 'minute').toISOString();
        user.failedLogins = 0;
        return fail(423, 'locked', say(request, text.locked), { lockedUntil: user.lockedUntil });
      }
      return fail(401, 'invalid_credentials', say(request, text.invalid), {
        attemptsLeft: MAX_ATTEMPTS - user.failedLogins,
      });
    }
    if (!user.twoFactor) return signedIn(user);

    const challengeId = nextId('otp');
    challenges.set(challengeId, { userId: user.id, expiresAt: Date.now() + 5 * 60_000 });
    return HttpResponse.json({ next: 'otp', challengeId, maskedPhone: maskPhone(user.phone) });
  }),

  /** The key is a factor of its own: no SMS code after it. The real backend matches by PINFL. */
  open.post('/auth/eds', async ({ request }) => {
    const { pkcs7 } = (await request.json()) as { pkcs7: string };
    const auth = authenticate(pkcs7);
    if (auth.status !== 1)
      return fail(401, 'invalid_signature', say(request, text.edsRejected), { status: auth.status });
    const user = db.users.find((u) => u.fullName === auth.certificate.holder);
    if (!user) return fail(404, 'not_linked', say(request, text.edsNotLinked));
    return signedIn(user);
  }),

  open.post('/auth/login/otp', async ({ request }) => {
    const { challengeId, code } = (await request.json()) as { challengeId: string; code: string };
    const challenge = challenges.get(challengeId);
    if (!challenge || challenge.expiresAt < Date.now())
      return fail(410, 'challenge_expired', say(request, text.expired));
    if (!CODE_PATTERN.test(code)) return fail(400, 'invalid_code', say(request, text.invalidCode));
    challenges.delete(challengeId);
    return signedIn(db.users.find((u) => u.id === challenge.userId)!);
  }),

  open.post('/auth/otp/resend', async ({ request }) => {
    const { challengeId } = (await request.json()) as { challengeId: string };
    const challenge = challenges.get(challengeId);
    if (!challenge) return fail(410, 'challenge_expired', say(request, text.expired));
    challenge.expiresAt = Date.now() + 5 * 60_000;
    return noContent();
  }),

  open.post('/auth/password-reset/request', () => noContent()),

  open.post('/auth/password-reset/confirm', async ({ request }) => {
    const { phone, code, password } = (await request.json()) as {
      phone: string;
      code: string;
      password: string;
    };
    const user = db.users.find((u) => u.phone === normalizePhone(phone));
    if (!user || !CODE_PATTERN.test(code)) return fail(400, 'invalid_code', say(request, text.invalidCode));
    if (!checkPassword(password, password).valid) return fail(422, 'weak_password', say(request, text.weak));
    user.password = password;
    user.failedLogins = 0;
    user.lockedUntil = null;
    revokeOtherSessions(user.id);
    return noContent();
  }),

  open.get<{ token: string }>('/invites/:token', ({ request, params }) => {
    const { member, expiresAt } = inviteOf(params.token);
    if (!member || member.status === 'active')
      return fail(404, 'invite_not_found', say(request, text.inviteMissing));
    if (member.status === 'expired' || expiresAt.isBefore(dayjs())) {
      return fail(410, 'invite_expired', say(request, text.inviteExpired), { phone: member.phone });
    }
    const role = db.roles.find((r) => r.id === member.roleId)!;
    const owner = db.members.find(
      (m) =>
        m.merchantId === member.merchantId && db.roles.find((r) => r.id === m.roleId)?.system === 'owner',
    );
    return HttpResponse.json({
      merchantName: merchantById(member.merchantId)!.legalName,
      systemRole: role.system,
      roleName: role.name,
      branches:
        member.scope === 'all'
          ? null
          : member.scope
              .map((id) => db.branches.find((b) => b.id === id)?.shortName)
              .filter(Boolean)
              .join(', '),
      invitedBy: owner?.name ?? '',
      phone: member.phone,
      suggestedLogin: suggestLogin(member.name),
      expiresAt: expiresAt.toISOString(),
    });
  }),

  open.post<{ token: string }>('/invites/:token/accept', async ({ request, params }) => {
    const { member, expiresAt } = inviteOf(params.token);
    if (!member || member.status === 'active')
      return fail(404, 'invite_not_found', say(request, text.inviteMissing));
    if (member.status === 'expired' || expiresAt.isBefore(dayjs())) {
      return fail(410, 'invite_expired', say(request, text.inviteExpired), { phone: member.phone });
    }
    const { login, password } = (await request.json()) as { login: string; password: string };
    if (!LOGIN_PATTERN.test(login)) return fail(422, 'login_invalid', say(request, text.loginInvalid));
    if (db.users.some((u) => u.login === login))
      return fail(409, 'login_taken', say(request, text.loginTaken));
    if (!checkPassword(password, password).valid) return fail(422, 'weak_password', say(request, text.weak));

    const user: UserRecord = {
      id: nextId('u'),
      fullName: member.name,
      shortName: member.name,
      phone: member.phone,
      login,
      email: null,
      password,
      twoFactor: false,
      failedLogins: 0,
      lockedUntil: null,
    };
    db.users.push(user);
    member.userId = user.id;
    member.status = 'active';
    member.inviteToken = null;
    recordLogin(user.id);
    return HttpResponse.json({ token: tokenFor(user.id) });
  }),

  secured.post('/auth/logout', null, () => noContent()),
];
