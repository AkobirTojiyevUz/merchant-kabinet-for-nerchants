import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Branch, BranchPublication, Hours } from '@/shared/types/entities';
import { hoursSummary, WEEKDAYS, type DayLabel } from './hours';

/** City reference values as the backend stores them, with their translation keys. */
export const CITIES = [
  { value: 'Ташкент', key: 'tashkent' },
  { value: 'Самарканд', key: 'samarkand' },
  { value: 'Бухара', key: 'bukhara' },
  { value: 'Наманган', key: 'namangan' },
] as const;

const TASHKENT_DISTRICTS = [
  'almazar',
  'bektemir',
  'mirabad',
  'mirzo_ulugbek',
  'sergeli',
  'uchtepa',
  'chilanzar',
  'shaykhantakhur',
  'yunusabad',
  'yakkasaray',
  'yashnabad',
  'yangihayot',
] as const;

/** Regional cities are split only into the city itself and its suburbs. */
const REGIONAL_DISTRICTS = ['center', 'suburb'] as const;

type DistrictKey = (typeof TASHKENT_DISTRICTS)[number] | (typeof REGIONAL_DISTRICTS)[number];

export const districtsOf = (city: string): readonly DistrictKey[] =>
  city === CITIES[0].value ? TASHKENT_DISTRICTS : REGIONAL_DISTRICTS;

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

  const district = useCallback(
    (cityValue: string, key: string) =>
      t(`district.${key as DistrictKey}`, { defaultValue: key, city: city(cityValue) }),
    [t, city],
  );

  /** «Ташкент · Чиланзарский» for lists. */
  const place = useCallback(
    (b: Pick<Branch, 'city' | 'district'>) =>
      [city(b.city), b.district && district(b.city, b.district)].filter(Boolean).join(' · '),
    [city, district],
  );

  return { hours, reason, city, district, place };
}
