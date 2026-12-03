import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { BranchPublication, Hours } from '@/shared/types/entities';
import { hoursSummary, WEEKDAYS, type DayLabel } from './hours';

/** City reference values as the backend stores them, with their translation keys. */
export const CITIES = [
  { value: 'Ташкент', key: 'tashkent' },
  { value: 'Самарканд', key: 'samarkand' },
  { value: 'Бухара', key: 'bukhara' },
  { value: 'Наманган', key: 'namangan' },
] as const;

export function useBranchLabels() {
  const { t } = useTranslation('branches');

  const hours = useCallback(
    (value: Hours) => {
      const labels = Object.fromEntries(
        [...WEEKDAYS, 'monSat', 'daily'].map((d) => [d, t(`days.${d as DayLabel}`)]),
      ) as Record<DayLabel, string>;
      return hoursSummary(value, labels, t('days.off'));
    },
    [t],
  );

  const reason = useCallback(
    (publication: BranchPublication) =>
      publication.state === 'unpublished' ? t(`reason.${publication.reason}`) : null,
    [t],
  );

  const city = useCallback(
    (value: string) => {
      const known = CITIES.find((c) => c.value === value);
      return known ? t(`city.${known.key}`) : value;
    },
    [t],
  );

  return { hours, reason, city };
}
