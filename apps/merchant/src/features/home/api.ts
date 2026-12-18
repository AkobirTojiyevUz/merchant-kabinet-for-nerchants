import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { UNKNOWN_POLL_MS } from '@/features/terminals/api';
import { http, merchantPath } from '@/shared/api';
import type { InstallmentProduct } from '@/shared/types/domain';
import type { Dashboard, DashboardPeriod, Overview, SeriesPoint } from './types';

export interface DashboardFilters {
  period: DashboardPeriod;
  product?: InstallmentProduct;
}

/** Dev still names the BNPL series `uzcard` in the dashboard answer; the contract says `bnpl`. */
type Legacy<T> = T & { uzcard?: T[keyof T] };

const overview = (merchantId: string) => unwrap(http.get<Overview>(merchantPath(merchantId, '/overview')));

const dashboard = (merchantId: string, filters: DashboardFilters) =>
  unwrap(
    http.get<Omit<Dashboard, 'series'> & { series: Legacy<SeriesPoint>[] }>(
      merchantPath(merchantId, '/dashboard'),
      { params: filters },
    ),
  ).then(({ series, ...rest }) => ({
    ...rest,
    series: series.map(({ uzcard, ...point }) => ({ ...point, bnpl: point.bnpl ?? uzcard ?? 0 })),
  }));

export const homeQueries = {
  overview: (merchantId: string) =>
    queryOptions({
      queryKey: ['overview', merchantId],
      queryFn: (): Promise<Overview> => overview(merchantId),
      refetchInterval: (query) =>
        query.state.data?.productStatesAvailable === false ? UNKNOWN_POLL_MS : false,
    }),
  dashboard: (merchantId: string, filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['dashboard', merchantId, filters],
      queryFn: (): Promise<Dashboard> => dashboard(merchantId, filters),
      placeholderData: keepPreviousData,
      retry: false,
    }),
};
