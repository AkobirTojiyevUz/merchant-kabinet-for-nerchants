import { HttpResponse } from 'msw';
import type { NewStaffMember, StaffCommand, StaffMember } from '@/features/staff/types';
import { LOCKED_ROLE, PERMISSIONS, permissionsOf, type Permission } from '@/shared/auth/permissions';
import { LATIN_LOGIN, STAFF_ROLES, type StaffRole } from '@/shared/types/domain';
import { db, nextId, writeAudit } from '../db';
import { fail, paginate, say, secured } from '../http';

const toMember = ({ id, name, login, role, lastLoginAt, status }: StaffMember): StaffMember => ({
  id,
  name,
  login,
  role,
  lastLoginAt,
  status,
});

const ROLE_NAME: Record<StaffRole, string> = {
  admin: 'Администратор',
  operations: 'Операции',
  moderator: 'Модератор',
  support: 'Поддержка',
  marketing: 'Маркетинг',
};

const NOT_YOURSELF = {
  ru: 'Свою учётную запись меняет другой администратор',
  uz: 'O‘z hisobingizni boshqa administrator o‘zgartiradi',
};

const COMMAND_AUDIT = {
  reset_password: 'staff_password_reset',
  end_session: 'staff_session_ended',
  block: 'staff_blocked',
  unblock: 'staff_unblocked',
} as const;

const matrix = () =>
  Object.fromEntries(STAFF_ROLES.map((role) => [role, permissionsOf(db.rolePermissions, role)]));

export const staffHandlers = [
  secured.get('/staff', 'staff.manage', () => HttpResponse.json(db.staff.map(toMember))),

  secured.post('/staff', 'staff.manage', async ({ request, user: { actor } }) => {
    const body = (await request.json()) as NewStaffMember;
    const login = (body.login ?? '').trim().toLowerCase();
    if (!body.name?.trim() || !LATIN_LOGIN.test(login) || !STAFF_ROLES.includes(body.role)) {
      return fail(
        422,
        'validation',
        say(request, { ru: 'Проверьте поля формы', uz: 'Forma maydonlarini tekshiring' }),
      );
    }
    if (db.staff.some((s) => s.login === login)) {
      return fail(409, 'login_taken', say(request, { ru: 'Логин уже занят', uz: 'Login band' }));
    }
    // no password until the employee opens the invitation link
    const member = {
      id: nextId('s'),
      name: body.name.trim(),
      login,
      role: body.role,
      lastLoginAt: null,
      status: 'invited' as const,
      password: '',
    };
    db.staff.push(member);
    writeAudit(actor, 'staff_invited', `${member.name} · ${ROLE_NAME[member.role]}`);
    return HttpResponse.json(toMember(member), { status: 201 });
  }),

  secured.put<{ id: string }>(
    '/staff/:id/role',
    'staff.manage',
    async ({ params, request, user: { actor } }) => {
      const member = db.staff.find((s) => s.id === params.id);
      if (!member) return fail(404, 'not_found', 'Employee not found');
      if (member.id === actor.id) return fail(403, 'own_account', say(request, NOT_YOURSELF));
      const { role } = (await request.json()) as Pick<StaffMember, 'role'>;
      if (!STAFF_ROLES.includes(role)) return fail(422, 'validation', 'Unknown role');
      member.role = role;
      writeAudit(actor, 'staff_role_changed', `${member.name} → ${ROLE_NAME[role]}`);
      return HttpResponse.json(toMember(member));
    },
  ),

  secured.post<{ id: string; command: StaffCommand }>(
    '/staff/:id/:command',
    'staff.manage',
    ({ params, request, user: { actor } }) => {
      const member = db.staff.find((s) => s.id === params.id);
      if (!member) return fail(404, 'not_found', 'Employee not found');
      if (!(params.command in COMMAND_AUDIT)) return fail(404, 'not_found', 'Unknown command');
      if (member.id === actor.id) return fail(403, 'own_account', say(request, NOT_YOURSELF));

      // the session token is dropped on the server; unblocking leaves the employee signed out
      if (params.command === 'end_session' && member.status === 'active') member.status = 'session_closed';
      if (params.command === 'block') member.status = 'blocked';
      if (params.command === 'unblock') member.status = 'session_closed';
      writeAudit(actor, COMMAND_AUDIT[params.command], member.name);
      return HttpResponse.json(toMember(member));
    },
  ),

  secured.get('/roles', 'staff.manage', () => HttpResponse.json(matrix())),

  secured.put<{ role: StaffRole }>(
    '/roles/:role',
    'staff.manage',
    async ({ params, request, user: { actor } }) => {
      if (!STAFF_ROLES.includes(params.role)) return fail(404, 'not_found', 'Unknown role');
      if (params.role === LOCKED_ROLE) {
        return fail(
          409,
          'locked_role',
          say(request, {
            ru: 'Права администратора изменить нельзя',
            uz: 'Administrator huquqlarini o‘zgartirib bo‘lmaydi',
          }),
        );
      }
      const { permissions } = (await request.json()) as { permissions: Permission[] };
      db.rolePermissions[params.role] = PERMISSIONS.filter((p) => permissions.includes(p));
      writeAudit(actor, 'role_permissions_changed', ROLE_NAME[params.role]);
      return HttpResponse.json(matrix());
    },
  ),

  secured.get('/audit-log', 'audit.view', ({ request }) => {
    const url = new URL(request.url);
    const actorId = url.searchParams.get('actorId');
    const action = url.searchParams.get('action');

    const rows = db.audit
      .filter((entry) => !actorId || entry.actor.id === actorId)
      .filter((entry) => !action || entry.action === action)
      .toSorted((a, b) => b.at.localeCompare(a.at));

    return HttpResponse.json(paginate(rows, url));
  }),
];
