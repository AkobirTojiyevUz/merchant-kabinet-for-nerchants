import { createMockKit } from '@uzcard/mock-kit';
import { env } from '@/config/env';
import { permissionsOf, type Permission } from '@/shared/auth/permissions';
import { db, persistDb } from './db';

export { fail, includesText, paginate, say, textField, TOKEN_PREFIX } from '@uzcard/mock-kit';

/** Signed-in employee plus the short reference written into audit records. */
const withActor = (id: string) => {
  const staff = db.staff.find((s) => s.id === id);
  return staff && { ...staff, actor: { id: staff.id, name: staff.name } };
};

export const { api, secured } = createMockKit({
  apiUrl: env.apiUrl,
  findUser: withActor,
  allowed: (user, permission: Permission) =>
    permissionsOf(db.rolePermissions, user.role).includes(permission),
  persist: persistDb,
});
