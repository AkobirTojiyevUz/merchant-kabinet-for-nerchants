import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { InstallmentProduct, InstallmentTerm, ProductCode } from '@/shared/types/domain';
import type { TerminalProduct, TerminalReason } from '@/shared/types/entities';
import type { HistoryEntry } from './types';

const REASONS: readonly string[] = [
  'processing_timeout',
  'processing_rejected',
  'approval_rejected',
  'mcc_not_allowed',
  'merchant_blocked',
  'terminal_suspended',
  'offer_expired',
] satisfies TerminalReason[];

/** Human text for a product status reason (code + params from the server). */
export function useReasonText() {
  const { t } = useTranslation('terminals');
  return useCallback(
    (state: TerminalProduct | null) =>
      state?.reason ? t(`reason.${state.reason}`, { mcc: '', ...state.reasonParams }) : null,
    [t],
  );
}

export function useTermLabel() {
  const { t } = useTranslation('terminals');
  return useCallback((term: InstallmentTerm) => t('conditions.term', { count: term }), [t]);
}

/** «Оферта «Этическая рассрочка» v1.0» line of the signing list; without a version when Dev has none yet. */
export function useOfferItem() {
  const { t } = useTranslation('common');
  return useCallback(
    (product: InstallmentProduct, version: string | null) =>
      [t(`offerDocument.${product}`), version && `v${version}`].filter(Boolean).join(' '),
    [t],
  );
}

export function useProductName() {
  const { t } = useTranslation('common');
  return useCallback((product: ProductCode) => t(`product.${product}`), [t]);
}

export function useHistoryText() {
  const { t } = useTranslation('terminals');
  const productName = useProductName();
  return useCallback(
    ({ event, params }: HistoryEntry) => {
      const text = t(`history.${event}`, {
        ...params,
        product: params.product ? productName(params.product as ProductCode) : '',
      });
      const reason = params.reason as TerminalReason | undefined;
      return reason && REASONS.includes(reason) ? `${text}: ${t(`reasonShort.${reason}`)}` : text;
    },
    [t, productName],
  );
}
