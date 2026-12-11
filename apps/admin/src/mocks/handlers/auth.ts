import { delay, http, HttpResponse } from 'msw';
import type { LoginPayload } from '@/features/auth/api';
import { permissionsOf } from '@/shared/auth/permissions';
import { db, now } from '../db';
import { api, fail, secured, TOKEN_PREFIX } from '../http';
import type { StaffRecord } from '../seed';

const publicUser = ({ id, name, login, role }: StaffRecord) => ({
  id,
  name,
  login,
  role,
  permissions: permissionsOf(db.rolePermissions, role),
});

export const authHandlers = [
  http.post(api('/auth/login'), async ({ request }) => {
    await delay(500);
    const { login, password } = (await request.json()) as LoginPayload;
    const user = db.staff.find((s) => s.login === login.trim().toLowerCase());
    // invited employees have no password until they open the invitation link
    if (!user?.password || user.password !== password)
      return fail(401, 'invalid_credentials', 'Invalid login or password');
    if (user.status === 'blocked') return fail(423, 'locked', 'Account locked');
    user.lastLoginAt = now();
    user.status = 'active';
    return HttpResponse.json({ token: `${TOKEN_PREFIX}${user.id}`, user: publicUser(user) });
  }),

  secured.get('/auth/me', null, ({ user }) => HttpResponse.json(publicUser(user))),

  secured.post('/auth/logout', null, () => new HttpResponse(null, { status: 204 })),
];
