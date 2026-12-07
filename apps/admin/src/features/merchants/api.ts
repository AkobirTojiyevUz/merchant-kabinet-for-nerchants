import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { Approval } from '@/features/approvals/types';
import type { Paginated } from '@/shared/types/domain';
import type {
  ChannelOwnerOption,
  MerchantFilters,
  MerchantListItem,
  MerchantWithCategory,
  ReassignPayload,
} from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export const merchantsApi = {
  list: (filters: MerchantFilters) =>
    unwrap(http.get<Paginated<MerchantListItem>>('/merchants', { params: filters })),
  get: (id: string) => unwrap(http.get<MerchantWithCategory>(`/merchants/${id}`)),
  block: (id: string, reason: string) => unwrap(http.post<Approval>(`/merchants/${id}/block`, { reason })),
  unblock: (id: string, reason: string) =>
    unwrap(http.post<Approval>(`/merchants/${id}/unblock`, { reason })),
  reassign: (id: string, payload: ReassignPayload) =>
    unwrap(http.post<Approval>(`/merchants/${id}/channel`, payload)),
  retryTerminal: (tid: string) => unwrap(http.post<void>(`/terminals/${tid}/retry`)),
  channelOwners: () => unwrap(http.get<ChannelOwnerOption[]>('/channel-owners')),
};

export const merchantKeys = {
  all: ['merchants'] as const,
  list: (filters: MerchantFilters) => [...merchantKeys.all, 'list', filters] as const,
  detail: (id: string) => [...merchantKeys.all, 'detail', id] as const,
};

export const merchantQueries = {
  list: (filters: MerchantFilters) =>
    queryOptions({
      queryKey: merchantKeys.list(filters),
      queryFn: () => merchantsApi.list(filters),
      placeholderData: keepPreviousData,
    }),
  detail: (id: string) =>
    queryOptions({ queryKey: merchantKeys.detail(id), queryFn: () => merchantsApi.get(id) }),
  channelOwners: () =>
    queryOptions({
      queryKey: ['channel-owners'],
      queryFn: merchantsApi.channelOwners,
      staleTime: 5 * 60_000,
    }),
};
