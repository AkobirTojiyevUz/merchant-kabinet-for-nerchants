import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ProductCode } from '@/shared/types/domain';
import type { Dashboard, DashboardPeriod, Overview } from './types';

export interface DashboardFilters {
  period: DashboardPeriod;
  product?: ProductCode;
}

export const homeQueries = {
  overview: (merchantId: string) =>
    queryOptions({
      queryKey: ['overview', merchantId],
      queryFn: () => unwrap(http.get<Overview>(merchantPath(merchantId, '/overview'))),
    }),
  dashboard: (merchantId: string, filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['dashboard', merchantId, filters],
      queryFn: () => unwrap(http.get<Dashboard>(merchantPath(merchantId, '/dashboard'), { params: filters })),
      placeholderData: keepPreviousData,
      retry: false,
    }),
};
