import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, idempotent, merchantPath, numericId } from '@/shared/api';
import { signedRequest, type SignedAction } from '@/shared/eds/api';
import type { ISODate, Permission, SystemRole } from '@/shared/types/domain';

export type MemberStatus = 'active' | 'invited' | 'expired' | 'blocked';

export interface Member {
  id: string;
  name: string;
  phone: string;
  roleId: string;
  isOwner: boolean;
  scope: 'all' | string[];
  scopeBranches: { id: string; shortName: string }[];
  status: MemberStatus;
}

export interface Role {
  id: string;
  name: string;
  system: SystemRole | null;
  permissions: Permission[];
  members: number;
}

export type StaffAction =
  | 'invited'
  | 'reinvited'
  | 'updated'
  | 'blocked'
  | 'unblocked'
  | 'roleCreated'
  | 'roleUpdated'
  | 'roleDeleted'
  | 'ownerChanged';

export interface StaffLogEntry {
  id: string;
  at: ISODate;
  actor: string;
  action: StaffAction;
  /** Interpolation values for `staff:log.{action}`. */
  params: Record<string, string>;
}

export interface MemberInput {
  name: string;
  phone: string;
  roleId: string;
  scope: 'all' | string[];
}

export interface RoleInput {
  name: string;
  permissions: Permission[];
}

export interface OwnerChangeInput {
  /** Where the current owner goes: stays as a manager or loses access. */
  previousOwner: 'manager' | 'disabled';
}

/** Branch ids travel as numbers. */
const toWire = <T extends { scope: MemberInput['scope'] }>(input: T) => ({
  ...input,
  scope: input.scope === 'all' ? 'all' : input.scope.map(numericId),
});

const p = merchantPath;

export const staffApi = {
  members: (m: string) => unwrap(http.get<Member[]>(p(m, '/members'))),
  invite: (m: string, input: MemberInput) =>
    idempotent(`invite:${m}`, toWire(input), (config) =>
      unwrap(http.post<Member>(p(m, '/invites'), toWire(input), config)),
    ),
  update: (m: string, id: string, input: Omit<MemberInput, 'phone'>) =>
    unwrap(http.put<Member>(p(m, `/members/${id}`), toWire(input))),
  resend: (m: string, id: string) => unwrap(http.post<Member>(p(m, `/members/${id}/resend`))),
  setBlocked: (m: string, id: string, blocked: boolean) =>
    unwrap(http.post<Member>(p(m, `/members/${id}/${blocked ? 'block' : 'unblock'}`))),

  roles: (m: string) => unwrap(http.get<Role[]>(p(m, '/roles'))),
  createRole: (m: string, input: RoleInput) => unwrap(http.post<Role>(p(m, '/roles'), input)),
  updateRole: (m: string, id: string, input: RoleInput) =>
    unwrap(http.put<Role>(p(m, `/roles/${id}`), input)),
  deleteRole: (m: string, id: string) => unwrap(http.delete<void>(p(m, `/roles/${id}`))),

  log: (m: string) => unwrap(http.get<StaffLogEntry[]>(p(m, '/staff-log'))),
  /** Signed by the new director; `certificateId` is informational only. */
  changeOwner: (m: string, input: OwnerChangeInput & { certificateId?: string }, signed: SignedAction) =>
    unwrap(http.post<Member>(p(m, '/owner-change'), { ...input, ...signed }, signedRequest(signed))),
};

export const staffKeys = {
  all: (m: string) => ['staff', m] as const,
  members: (m: string) => [...staffKeys.all(m), 'members'] as const,
  roles: (m: string) => [...staffKeys.all(m), 'roles'] as const,
  log: (m: string) => [...staffKeys.all(m), 'log'] as const,
};

export const staffQueries = {
  members: (m: string) =>
    queryOptions({ queryKey: staffKeys.members(m), queryFn: () => staffApi.members(m) }),
  roles: (m: string) => queryOptions({ queryKey: staffKeys.roles(m), queryFn: () => staffApi.roles(m) }),
  log: (m: string) => queryOptions({ queryKey: staffKeys.log(m), queryFn: () => staffApi.log(m) }),
};
