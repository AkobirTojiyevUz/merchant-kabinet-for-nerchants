import { formatDate, formatTiyin, joinMeta } from '@uzcard/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Operation } from './types';

/** ISO 4217 numeric code of the sum. */
const SUM = 860;

/** Shared cell texts for operation rows (operations page, home «Последние продажи»). */
export function useOperationFormat() {
  const { t } = useTranslation('common');
  return useMemo(
    () => ({
      amount: (op: Operation) =>
        formatTiyin(
          op.amount,
          op.currency === SUM ? t('currency') : (op.currencyCode ?? String(op.currency)),
        ),
      // No product: a plain QR payment (TezQR) — not an installment, so no term either.
      product: (op: Operation) =>
        op.product
          ? [t(`product.${op.product}`), op.channel === 'qr' ? 'QR' : null].filter(Boolean).join(' · ')
          : t('product.qrPayment'),
      term: (op: Operation) => (op.product && op.term ? t('months', { count: op.term }) : '—'),
      /** Product and term in one line, without a dangling separator for QR payments. */
      productTerm: (op: Operation) =>
        op.product && op.term
          ? `${[t(`product.${op.product}`), op.channel === 'qr' ? 'QR' : null].filter(Boolean).join(' · ')} · ${t('months', { count: op.term })}`
          : t('product.qrPayment'),
      when: (op: Operation) => formatDate(op.at, 'short'),
      place: (op: Operation) => joinMeta(op.branchLabel, op.tid),
    }),
    [t],
  );
}
