import { useCallback } from 'react';
import { useCanConnectProduct } from '@/features/products/api';
import type { OfferRecord } from '@/shared/types/entities';

/** The server gives no document for the offer of a product the merchant's business may not have. */
export function useCanSignOffer() {
  const canConnectProduct = useCanConnectProduct();
  return useCallback(
    ({ document }: Pick<OfferRecord, 'document'>) => document === 'platform' || canConnectProduct(document),
    [canConnectProduct],
  );
}
