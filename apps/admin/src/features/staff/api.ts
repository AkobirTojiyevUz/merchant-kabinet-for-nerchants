import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { Permission, RolePermissions } from '@/shared/auth/permissions';
import type { Paginated, StaffRole } from '@/shared/types/domain';
import type { AuditEntry, AuditFilters, NewStaffMember, StaffCommand, StaffMember } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export const staffApi = {
  list: () => unwrap(http.get<StaffMember[]>('/staff')),
  invite: (member: NewStaffMember) => unwrap(http.post<StaffMember>('/staff', member)),
  setRole: ({ id, role }: Pick<StaffMember, 'id' | 'role'>) =>
    unwrap(http.put<StaffMember>(`/staff/${id}/role`, { role })),
  run: ({ id, command }: { id: string; command: StaffCommand }) =>
    unwrap(http.post<StaffMember>(`/staff/${id}/${command}`)),

  roles: () => unwrap(http.get<RolePermissions>('/roles')),
  setRolePermissions: ({ role, permissions }: { role: StaffRole; permissions: Permission[] }) =>
    unwrap(http.put<RolePermissions>(`/roles/${role}`, { permissions })),

  auditLog: (filters: AuditFilters) =>
    unwrap(http.get<Paginated<AuditEntry>>('/audit-log', { params: filters })),
};

export const staffKeys = {
  all: ['staff'] as const,
  list: () => [...staffKeys.all, 'list'] as const,
  roles: () => [...staffKeys.all, 'roles'] as const,
  audit: (filters: AuditFilters) => ['audit-log', filters] as const,
};

export const staffQueries = {
  list: () => queryOptions({ queryKey: staffKeys.list(), queryFn: staffApi.list }),
  roles: () => queryOptions({ queryKey: staffKeys.roles(), queryFn: staffApi.roles }),
  audit: (filters: AuditFilters) =>
    queryOptions({
      queryKey: staffKeys.audit(filters),
      queryFn: () => staffApi.auditLog(filters),
      placeholderData: keepPreviousData,
    }),
};
