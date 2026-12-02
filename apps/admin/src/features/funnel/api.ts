import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { FunnelFilters, FunnelReport } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export const funnelApi = {
  report: (filters: FunnelFilters) => unwrap(http.get<FunnelReport>('/funnel', { params: filters })),
  exportCsv: (filters: FunnelFilters) =>
    unwrap(http.get<Blob>('/funnel/export', { params: filters, responseType: 'blob' })),
};

export const funnelKeys = {
  all: ['funnel'] as const,
  report: (filters: FunnelFilters) => [...funnelKeys.all, filters] as const,
};

export const funnelQueries = {
  report: (filters: FunnelFilters) =>
    queryOptions({
      queryKey: funnelKeys.report(filters),
      queryFn: () => funnelApi.report(filters),
      placeholderData: keepPreviousData,
    }),
};
