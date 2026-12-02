import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ProductInfo, ProductSummary } from './types';

export const productsApi = {
  catalog: () => unwrap(http.get<ProductInfo[]>('/products')),
  summaries: (merchantId: string) =>
    unwrap(http.get<ProductSummary[]>(merchantPath(merchantId, '/products'))),
};

export const productQueries = {
  catalog: () =>
    queryOptions({ queryKey: ['product-catalog'], queryFn: productsApi.catalog, staleTime: 10 * 60_000 }),
  summaries: (merchantId: string) =>
    queryOptions({ queryKey: ['products', merchantId], queryFn: () => productsApi.summaries(merchantId) }),
};
