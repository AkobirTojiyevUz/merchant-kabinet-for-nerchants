import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap, type LocalizedName } from '@uzcard/ui';
import type { Approval } from '@/features/approvals/types';
import { http } from '@/shared/api';
import type { Paginated } from '@/shared/types/domain';
import type {
  ChannelOwnerOption,
  MerchantFilters,
  MerchantRow,
  MerchantUserAction,
  MerchantWithCategory,
  ReassignPayload,
} from './types';

/** Category tree trimmed to what list filters need. */
export interface CategoryOption {
  key: string;
  name: LocalizedName;
  subcategories: { key: string; name: LocalizedName }[];
}

export const merchantsApi = {
  list: (filters: MerchantFilters) =>
    unwrap(http.get<Paginated<MerchantRow>>('/merchants', { params: filters })),
  categories: () => unwrap(http.get<CategoryOption[]>('/merchants/categories')),
  get: (id: string) => unwrap(http.get<MerchantWithCategory>(`/merchants/${id}`)),
  block: (id: string, reason: string) => unwrap(http.post<Approval>(`/merchants/${id}/block`, { reason })),
  unblock: (id: string, reason: string) =>
    unwrap(http.post<Approval>(`/merchants/${id}/unblock`, { reason })),
  reassign: (id: string, payload: ReassignPayload) =>
    unwrap(http.post<Approval>(`/merchants/${id}/channel`, payload)),
  remind: (id: string) => unwrap(http.post<void>(`/merchants/${id}/remind`)),
  setBranchHidden: ({ id, branchId, hidden }: { id: string; branchId: string; hidden: boolean }) =>
    unwrap(http.post<void>(`/merchants/${id}/branches/${branchId}/${hidden ? 'hide' : 'show'}`)),
  userAction: ({ id, userId, action }: { id: string; userId: string; action: MerchantUserAction }) =>
    unwrap(http.post<Approval | undefined>(`/merchants/${id}/users/${userId}`, { action })),
  retryTerminal: (tid: string) => unwrap(http.post<void>(`/terminals/${tid}/retry`)),
  suspendTerminal: ({ tid, reason }: { tid: string; reason: string }) =>
    unwrap(http.post<Approval>(`/terminals/${tid}/suspend`, { reason })),
  resumeTerminal: (tid: string) => unwrap(http.post<void>(`/terminals/${tid}/resume`)),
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
  categories: () =>
    queryOptions({
      queryKey: [...merchantKeys.all, 'categories'],
      queryFn: merchantsApi.categories,
      staleTime: 10 * 60_000,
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
