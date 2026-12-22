import { useQueryClient } from '@tanstack/react-query';
import { feedback } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useSignedAction } from '@/shared/eds/useSignedAction';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { OfferRecord } from '@/shared/types/entities';
import { documentKeys, documentsApi } from './api';

/** Owner signs an offer version with the entity's E-IMZO key; the deadline banner disappears after. */
export function useOfferSigning() {
  const { t } = useTranslation(['documents', 'common']);
  const merchantId = useMerchantId();
  const queryClient = useQueryClient();
  const { refreshContext } = useSession();

  const signing = useSignedAction({
    signing: (offer: OfferRecord) => ({ action: 'offerSign', params: { offerId: offer.id } }),
    items: (offer) => [
      t('signItem', { document: t(`common:offerDocument.${offer.document}`), version: offer.version }),
    ],
    run: (offer, signed) => documentsApi.sign(merchantId, offer.id, signed),
    onSuccess: async (offer) => {
      feedback.success(t('toast.signed', { version: offer.version }));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: documentKeys.all(merchantId) }),
        refreshContext(),
      ]);
    },
  });

  return {
    start: (offer: OfferRecord, onSigned?: () => void) => signing.mutate(offer, { onSuccess: onSigned }),
    pending: signing.isPending,
  };
}
