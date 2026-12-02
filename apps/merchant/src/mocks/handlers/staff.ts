import { createStore, fail, nextId, now, say } from '@uzcard/mock-kit';
import { normalizePhone as normalizePhoneDigits } from '@uzcard/ui';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type {
  Member,
  MemberInput,
  OwnerChangeInput,
  Role,
  RoleInput,
  StaffAction,
  StaffLogEntry,
} from '@/features/staff/api';
import { DEMO_CERTIFICATES } from '../eds';
import { db, merchantRoute } from '../core/db';
import type { MemberRecord, RoleRecord } from '../core/seed';

const SEED_LOG: [hoursAgo: number, action: StaffAction, params: Record<string, string>][] = [
  [5, 'invited', { name: 'Турсунова Г.', role: 'cashier' }],
  [5 * 24 + 3, 'invited', { name: 'Эргашев Б.', role: 'cashier' }],
  [9 * 24, 'reinvited', { name: 'Алимова Ш.' }],
  [12 * 24 + 2, 'invited', { name: 'Алимова Ш.', role: 'cashier' }],
  [18 * 24 + 5, 'updated', { name: 'Ходжаева Н.', role: 'Администратор филиала' }],
  [19 * 24, 'roleCreated', { role: 'Администратор филиала' }],
  [27 * 24 + 4, 'blocked', { name: 'Ли А.' }],
  [40 * 24, 'roleUpdated', { role: 'Старший кассир' }],
  [55 * 24 + 6, 'invited', { name: 'Норова М.', role: 'Старший кассир' }],
  [56 * 24, 'roleCreated', { role: 'Старший кассир' }],
  [70 * 24, 'invited', { name: 'Рахимов С.', role: 'cashier' }],
  [150 * 24, 'invited', { name: 'Юсупова Д.', role: 'accountant' }],
];

const local = createStore('uzcard-merchant.mock-staff.v2', () => ({
  log: SEED_LOG.map(
    ([hours, action, params], i): StaffLogEntry & { merchantId: string } => ({
      merchantId: 'e1',
      id: `staff-log-${i + 1}`,
      at: dayjs().subtract(hours, 'hour').toISOString(),
      actor: 'Каримов А. Б.',
      action,
      params,
    }),
  ),
}));

function writeLog(merchantId: string, actor: string, action: StaffAction, params: Record<string, string>) {
  local.data.log.unshift({ merchantId, id: nextId('sl'), at: now(), actor, action, params });
  local.persist();
}

const roleLabel = (role: RoleRecord) => role.system ?? role.name;

function memberView(m: MemberRecord): Member {
  const role = db.roles.find((r) => r.id === m.roleId);
  return {
    id: m.id,
    name: m.name,
    phone: m.phone,
    roleId: m.roleId,
    isOwner: role?.system === 'owner',
    scope: m.scope,
    scopeBranches:
      m.scope === 'all'
        ? []
        : m.scope.map((id) => ({ id, shortName: db.branches.find((b) => b.id === id)?.shortName ?? id })),
    status: m.status,
  };
}

const roleView = (r: RoleRecord): Role => ({
  id: r.id,
  name: r.name,
  system: r.system,
  permissions: r.permissions,
  members: db.members.filter((m) => m.roleId === r.id && m.status !== 'blocked').length,
});

const ownerRoleOf = (merchantId: string) =>
  db.roles.find((r) => r.merchantId === merchantId && r.system === 'owner')!;

function validateScope(request: Request, merchantId: string, roleId: string, scope: MemberInput['scope']) {
  const role = db.roles.find((r) => r.id === roleId && r.merchantId === merchantId);
  if (!role || role.system === 'owner') return say(request, { ru: 'Роль недоступна', uz: 'Rol mavjud emas' });
  if (scope !== 'all' && !scope.length)
    return say(request, { ru: 'Выберите хотя бы один филиал', uz: 'Kamida bitta filialni tanlang' });
  if (role.system === 'cashier' && (scope === 'all' || scope.length !== 1)) {
    return say(request, {
      ru: 'Кассир привязан ровно к одному филиалу',
      uz: 'Kassir faqat bitta filialga biriktiriladi',
    });
  }
  return null;
}

export const staffHandlers = [
  merchantRoute('get', '/members', { ownerOnly: true }, ({ merchant }) =>
    HttpResponse.json(db.members.filter((m) => m.merchantId === merchant.id).map(memberView)),
  ),

  merchantRoute('post', '/invites', { ownerOnly: true }, async ({ request, merchant, user }) => {
    const input = (await request.json()) as MemberInput;
    const phone = normalizePhoneDigits(input.phone);
    if (phone.length !== 12)
      return fail(
        422,
        'invalid_phone',
        say(request, {
          ru: 'Введите телефон полностью: +998 и 9 цифр',
          uz: 'Telefonni to‘liq kiriting: +998 va 9 ta raqam',
        }),
      );
    if (db.members.some((m) => m.merchantId === merchant.id && m.phone === phone)) {
      return fail(
        409,
        'exists',
        say(request, {
          ru: 'Сотрудник с этим телефоном уже есть',
          uz: 'Bu telefon raqamli xodim allaqachon bor',
        }),
      );
    }
    const error = validateScope(request, merchant.id, input.roleId, input.scope);
    if (error) return fail(422, 'invalid_scope', error);
    const record: MemberRecord = {
      id: nextId('mb'),
      merchantId: merchant.id,
      userId: null,
      name: input.name,
      phone,
      roleId: input.roleId,
      scope: input.scope,
      status: 'invited',
      invitedAt: now(),
      inviteToken: nextId('INV-'),
    };
    db.members.push(record);
    writeLog(merchant.id, user.shortName, 'invited', {
      name: record.name,
      role: roleLabel(db.roles.find((r) => r.id === input.roleId)!),
    });
    return HttpResponse.json(memberView(record), { status: 201 });
  }),

  merchantRoute<{ id: string }>(
    'put',
    '/members/:id',
    { ownerOnly: true },
    async ({ request, params, merchant, user }) => {
      const member = db.members.find((m) => m.id === params.id && m.merchantId === merchant.id);
      if (!member) return fail(404, 'not_found', 'Member not found');
      if (memberView(member).isOwner)
        return fail(
          409,
          'owner',
          say(request, { ru: 'Права владельца не меняются', uz: 'Egasining huquqlari o‘zgarmaydi' }),
        );
      const input = (await request.json()) as Omit<MemberInput, 'phone'>;
      const error = validateScope(request, merchant.id, input.roleId, input.scope);
      if (error) return fail(422, 'invalid_scope', error);
      Object.assign(member, { name: input.name, roleId: input.roleId, scope: input.scope });
      writeLog(merchant.id, user.shortName, 'updated', {
        name: member.name,
        role: roleLabel(db.roles.find((r) => r.id === input.roleId)!),
      });
      return HttpResponse.json(memberView(member));
    },
  ),

  ...(['resend', 'block', 'unblock'] as const).map((action) =>
    merchantRoute<{ id: string }>(
      'post',
      `/members/:id/${action}`,
      { ownerOnly: true },
      ({ request, params, merchant, user }) => {
        const member = db.members.find((m) => m.id === params.id && m.merchantId === merchant.id);
        if (!member) return fail(404, 'not_found', 'Member not found');
        if (memberView(member).isOwner)
          return fail(
            409,
            'owner',
            say(request, { ru: 'Владельца нельзя заблокировать', uz: 'Egani bloklab bo‘lmaydi' }),
          );
        if (action === 'resend') {
          Object.assign(member, { status: 'invited', invitedAt: now(), inviteToken: nextId('INV-') });
        } else {
          member.status = action === 'block' ? 'blocked' : member.userId ? 'active' : 'invited';
        }
        writeLog(
          merchant.id,
          user.shortName,
          action === 'resend' ? 'reinvited' : action === 'block' ? 'blocked' : 'unblocked',
          { name: member.name },
        );
        return HttpResponse.json(memberView(member));
      },
    ),
  ),

  merchantRoute('get', '/roles', { ownerOnly: true }, ({ merchant }) =>
    HttpResponse.json(db.roles.filter((r) => r.merchantId === merchant.id).map(roleView)),
  ),

  merchantRoute('post', '/roles', { ownerOnly: true }, async ({ request, merchant, user }) => {
    const input = (await request.json()) as RoleInput;
    if (!input.name.trim())
      return fail(422, 'invalid', say(request, { ru: 'Укажите название роли', uz: 'Rol nomini kiriting' }));
    const role: RoleRecord = {
      id: nextId('role'),
      merchantId: merchant.id,
      name: input.name.trim(),
      system: null,
      permissions: input.permissions,
    };
    db.roles.push(role);
    writeLog(merchant.id, user.shortName, 'roleCreated', { role: role.name });
    return HttpResponse.json(roleView(role), { status: 201 });
  }),

  merchantRoute<{ id: string }>(
    'put',
    '/roles/:id',
    { ownerOnly: true },
    async ({ request, params, merchant, user }) => {
      const role = db.roles.find((r) => r.id === params.id && r.merchantId === merchant.id);
      if (!role) return fail(404, 'not_found', 'Role not found');
      if (role.system)
        return fail(
          409,
          'system',
          say(request, { ru: 'Системная роль не редактируется', uz: 'Tizim roli tahrirlanmaydi' }),
        );
      const input = (await request.json()) as RoleInput;
      Object.assign(role, { name: input.name.trim(), permissions: input.permissions });
      writeLog(merchant.id, user.shortName, 'roleUpdated', { role: role.name });
      return HttpResponse.json(roleView(role));
    },
  ),

  merchantRoute<{ id: string }>(
    'delete',
    '/roles/:id',
    { ownerOnly: true },
    ({ request, params, merchant, user }) => {
      const role = db.roles.find((r) => r.id === params.id && r.merchantId === merchant.id);
      if (!role) return fail(404, 'not_found', 'Role not found');
      if (role.system || roleView(role).members > 0) {
        return fail(
          409,
          'in_use',
          say(request, {
            ru: 'Роль назначена сотрудникам — сначала смените им роль',
            uz: 'Rol xodimlarga biriktirilgan — avval ularning rolini o‘zgartiring',
          }),
        );
      }
      db.roles = db.roles.filter((r) => r.id !== role.id);
      writeLog(merchant.id, user.shortName, 'roleDeleted', { role: role.name });
      return new HttpResponse(null, { status: 204 });
    },
  ),

  merchantRoute('get', '/staff-log', { ownerOnly: true }, ({ merchant }) =>
    HttpResponse.json(local.data.log.filter((e) => e.merchantId === merchant.id)),
  ),

  merchantRoute('post', '/owner-change', { ownerOnly: true }, async ({ request, merchant, user, member }) => {
    const input = (await request.json()) as OwnerChangeInput;
    const cert = DEMO_CERTIFICATES.find((c) => c.id === input.certificateId);
    if (!cert || cert.inn !== merchant.inn) {
      return fail(
        422,
        'inn_mismatch',
        say(request, {
          ru: 'Ключ выдан на другой ИНН — смена владельца невозможна',
          uz: 'Kalit boshqa STIRga berilgan — egani almashtirib bo‘lmaydi',
        }),
      );
    }
    if (cert.holder === user.fullName) {
      return fail(
        409,
        'same_owner',
        say(request, {
          ru: 'Это ключ текущего владельца. Ключ должен вставить новый руководитель.',
          uz: 'Bu joriy egasining kaliti. Kalitni yangi rahbar ulashi kerak.',
        }),
      );
    }
    const managerRole = db.roles.find((r) => r.merchantId === merchant.id && r.system === 'manager')!;
    if (input.previousOwner === 'manager') member.roleId = managerRole.id;
    else member.status = 'blocked';
    const next: MemberRecord = {
      id: nextId('mb'),
      merchantId: merchant.id,
      userId: null,
      name: cert.holder,
      phone: '',
      roleId: ownerRoleOf(merchant.id).id,
      scope: 'all',
      status: 'invited',
      invitedAt: now(),
      inviteToken: nextId('INV-'),
    };
    db.members.push(next);
    writeLog(merchant.id, user.shortName, 'ownerChanged', { name: cert.holder });
    return HttpResponse.json(memberView(next));
  }),
];
