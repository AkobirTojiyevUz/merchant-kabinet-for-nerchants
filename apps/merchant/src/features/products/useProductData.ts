import { useQuery } from '@tanstack/react-query';
import { terminalQueries } from '@/features/terminals/api';
import { totalsFor } from '@/features/terminals/status';
import { useMerchantId } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { productQueries } from './api';

/** Catalog entry, merchant summary and terminal totals for one product. */
export function useProductData(code: ProductCode) {
  const merchantId = useMerchantId();
  const catalog = useQuery(productQueries.catalog());
  const summaries = useQuery(productQueries.summaries(merchantId));
  const terminals = useQuery(terminalQueries.list(merchantId));

  const items = terminals.data?.items ?? [];
  return {
    info: catalog.data?.find((p) => p.code === code),
    summary: summaries.data?.find((p) => p.code === code),
    terminals: items,
    branches: terminals.data?.branches ?? [],
    totals: totalsFor(items, code),
    loading: catalog.isPending || summaries.isPending || terminals.isPending,
  };
}
