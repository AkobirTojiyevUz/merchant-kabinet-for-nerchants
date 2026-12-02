import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { Paginated } from '@/shared/types/domain';
import type { AuditEntry, AuditFilters, StaffMember } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export const staffApi = {
  list: () => unwrap(http.get<StaffMember[]>('/staff')),
  auditLog: (filters: AuditFilters) =>
    unwrap(http.get<Paginated<AuditEntry>>('/audit-log', { params: filters })),
};

export const staffKeys = {
  all: ['staff'] as const,
  list: () => [...staffKeys.all, 'list'] as const,
  audit: (filters: AuditFilters) => ['audit-log', filters] as const,
};

export const staffQueries = {
  list: () => queryOptions({ queryKey: staffKeys.list(), queryFn: staffApi.list }),
  audit: (filters: AuditFilters) =>
    queryOptions({
      queryKey: staffKeys.audit(filters),
      queryFn: () => staffApi.auditLog(filters),
      placeholderData: keepPreviousData,
    }),
};
