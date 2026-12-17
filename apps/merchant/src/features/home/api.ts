import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ProductCode } from '@/shared/types/domain';
import type { Dashboard, DashboardPeriod, Overview, ProductAggregate, SeriesPoint } from './types';

export interface DashboardFilters {
  period: DashboardPeriod;
  product?: ProductCode;
}

/** Dev still names the BNPL product `uzcard` in these two answers; the contract says `bnpl`. */
type Legacy<T> = T & { uzcard?: T[keyof T] };

const overview = (merchantId: string) =>
  unwrap(
    http.get<Omit<Overview, 'products'> & { products: Legacy<Record<ProductCode, ProductAggregate>> }>(
      merchantPath(merchantId, '/overview'),
    ),
  ).then(({ products: { uzcard, ...products }, ...rest }) => ({
    ...rest,
    products: { ...products, bnpl: products.bnpl ?? uzcard ?? 'none' },
  }));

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
    }),
  dashboard: (merchantId: string, filters: DashboardFilters) =>
    queryOptions({
      queryKey: ['dashboard', merchantId, filters],
      queryFn: (): Promise<Dashboard> => dashboard(merchantId, filters),
      placeholderData: keepPreviousData,
      retry: false,
    }),
};
