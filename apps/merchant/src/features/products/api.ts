import { queryOptions, useQuery } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ProductCode } from '@/shared/types/domain';
import type { ProductInfo, ProductSummary } from './types';

export const productsApi = {
  catalog: () => unwrap(http.get<ProductInfo[]>('/products')),
  summaries: (merchantId: string) =>
    unwrap(http.get<ProductSummary[]>(merchantPath(merchantId, '/products'))),
};

/** Catalogue entry of one product: terms, default term, rate (shared by terminals and products). */
export function useProductInfo(code: ProductCode | undefined) {
  const catalog = useQuery(productQueries.catalog());
  return catalog.data?.find((p) => p.code === code);
}

export const productQueries = {
  catalog: () =>
    queryOptions({ queryKey: ['product-catalog'], queryFn: productsApi.catalog, staleTime: 10 * 60_000 }),
  summaries: (merchantId: string) =>
    queryOptions({ queryKey: ['products', merchantId], queryFn: () => productsApi.summaries(merchantId) }),
};
