import { formatDate, formatMoney } from '@uzcard/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Operation } from './types';

/** Shared cell texts for operation rows (operations page, home «Последние продажи»). */
export function useOperationFormat() {
  const { t } = useTranslation('common');
  return useMemo(
    () => ({
      amount: (op: Operation) => formatMoney(op.amount, t('currency')),
      product: (op: Operation) =>
        [t(`product.${op.product}`), op.channel === 'qr' ? 'QR' : null].filter(Boolean).join(' · '),
      term: (op: Operation) => t('months', { count: op.term }),
      when: (op: Operation) => formatDate(op.at, 'short'),
      place: (op: Operation) => [op.branchLabel, op.tid].filter(Boolean).join(' · '),
    }),
    [t],
  );
}
