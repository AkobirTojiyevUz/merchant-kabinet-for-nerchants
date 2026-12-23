import { useQuery } from '@tanstack/react-query';
import { terminalQueries } from '@/features/terminals/api';
import { totalsFor } from '@/features/terminals/status';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { forMerchant, isUnavailable, productQueries } from './api';

/** Catalog entry, merchant summary and terminal totals for one product. */
export function useProductData(code: ProductCode) {
  const merchantId = useMerchantId();
  const { merchant } = useSession();
  const catalog = useQuery(productQueries.catalog());
  const summaries = useQuery(productQueries.summaries(merchantId));
  const terminals = useQuery(terminalQueries.list(merchantId));

  const items = terminals.data?.items ?? [];
  const summary = summaries.data?.find((p) => p.code === code);
  const info = catalog.data?.find((p) => p.code === code);
  return {
    info: info && forMerchant(info, summary),
    summary,
    /** No new terminals: the business has no installments. Connected ones keep working. */
    unavailable: isUnavailable(summary),
    /** The summary's state, else the one `/context` reports (TezQR has no offer summary of its own). */
    aggregate: summary?.aggregate ?? merchant?.products?.[code] ?? null,
    terminals: items,
    branches: terminals.data?.branches ?? [],
    totals: totalsFor(items, code),
    loading: catalog.isPending || summaries.isPending || terminals.isPending,
  };
}
