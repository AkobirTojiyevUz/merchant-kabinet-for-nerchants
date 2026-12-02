import { describeError, feedback, useAction } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { OfferRecord } from '@/shared/types/entities';
import { documentKeys, documentsApi } from './api';

/** Owner signs an offer version with the entity's E-IMZO key; the deadline banner disappears after. */
export function useOfferSigning() {
  const { t } = useTranslation(['documents', 'common']);
  const merchantId = useMerchantId();
  const { membership, refreshContext } = useSession();
  const { sign } = useSignature();

  const submit = useAction(
    ({ id, signature }: { id: string; signature: string }) => documentsApi.sign(merchantId, id, signature),
    {
      invalidate: [documentKeys.all(merchantId)],
      success: (offer) => t('toast.signed', { version: offer.version }),
    },
  );

  const start = async (offer: OfferRecord) => {
    try {
      const { signature } = await sign({
        items: [
          t('signItem', { document: t(`common:offerDocument.${offer.document}`), version: offer.version }),
        ],
        inn: membership?.inn,
      });
      submit.mutate({ id: offer.id, signature }, { onSuccess: () => void refreshContext() });
    } catch (error) {
      if (!isSignCancelled(error)) feedback.error(describeError(error));
    }
  };

  return { start, pending: submit.isPending };
}
