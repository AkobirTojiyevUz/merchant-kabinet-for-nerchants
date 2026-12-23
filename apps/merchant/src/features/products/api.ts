import { queryOptions, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { InstallmentTerm, ProductCode } from '@/shared/types/domain';
import type { ProductInfo, ProductSummary } from './types';

export const productsApi = {
  catalog: () => unwrap(http.get<ProductInfo[]>('/products')),
  summaries: (merchantId: string) =>
    unwrap(http.get<ProductSummary[]>(merchantPath(merchantId, '/products'))),
};

/**
 * The catalogue entry with only the terms this merchant may use: a business limited to short
 * installments never sees the longer ones offered.
 */
export function forMerchant(info: ProductInfo, summary: ProductSummary | undefined): ProductInfo {
  const allowed = summary?.availableTerms;
  if (!allowed?.length) return info;
  const longest = Math.max(...allowed) as InstallmentTerm;
  const keep = (terms: InstallmentTerm[]) => terms.filter((term) => allowed.includes(term));
  return {
    ...info,
    // the limit may be shorter than the product's own standard term
    defaultTerm: allowed.includes(info.defaultTerm) ? info.defaultTerm : 0,
    terms: keep(info.terms),
    posTerms: keep(info.posTerms),
    qrTerms: keep(info.qrTerms),
    issuerLimits: info.issuerLimits.map((l) => (l.maxTerm > longest ? { ...l, maxTerm: longest } : l)),
  };
}

export const isUnavailable = (summary: ProductSummary | undefined) => summary?.available === false;

/** Product states of the merchant; the server gives them to the owner only, and only the owner connects. */
export function useSummaries() {
  const merchantId = useMerchantId();
  const { access } = useSession();
  return useQuery({ ...productQueries.summaries(merchantId), enabled: access.canSign });
}

/** Whether new terminals can be connected to a product; unknown counts as yes, the server decides. */
export function useCanConnectProduct() {
  const { data } = useSummaries();
  return useCallback((code: ProductCode) => !isUnavailable(data?.find((p) => p.code === code)), [data]);
}

/** Catalogue entry of one product: terms, default term, rate (shared by terminals and products). */
export function useProductInfo(code: ProductCode | undefined) {
  const catalog = useQuery(productQueries.catalog());
  const summaries = useSummaries();
  const info = catalog.data?.find((p) => p.code === code);
  return (
    info &&
    forMerchant(
      info,
      summaries.data?.find((p) => p.code === code),
    )
  );
}

export const productQueries = {
  catalog: () =>
    queryOptions({ queryKey: ['product-catalog'], queryFn: productsApi.catalog, staleTime: 10 * 60_000 }),
  summaries: (merchantId: string) =>
    queryOptions({ queryKey: ['products', merchantId], queryFn: () => productsApi.summaries(merchantId) }),
};
