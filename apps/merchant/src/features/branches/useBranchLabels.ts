import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Branch, BranchPublication, Hours } from '@/shared/types/entities';
import { joinMeta } from '@uzcard/ui';
import { hoursLines, WEEKDAYS, type DayLabel } from './hours';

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

export const districtsOf = (city: string | null): readonly DistrictKey[] =>
  !city ? [] : city === CITIES[0].value ? TASHKENT_DISTRICTS : REGIONAL_DISTRICTS;

export function useBranchLabels() {
  const { t } = useTranslation('branches');

  /** One line per day group: «Пн–Пт 09:00–21:00», «Вс выходной». Empty when no hours are set. */
  const hoursList = useCallback(
    (value: Hours) => {
      const labels = Object.fromEntries(
        [...WEEKDAYS, 'monSat', 'daily'].map((d) => [d, t(`days.${d as DayLabel}`)]),
      ) as Record<DayLabel, string>;
      return hoursLines(value, labels, t('days.off'));
    },
    [t],
  );

  /** The same in one line; null when no hours are set. */
  const hours = useCallback((value: Hours) => joinMeta(...hoursList(value)) || null, [hoursList]);

  const reason = useCallback(
    (publication: BranchPublication) =>
      // a reason added on the server before this build knows it: say nothing rather than show a key
      publication.state === 'unpublished'
        ? t(`reason.${publication.reason}`, { defaultValue: '' }) || null
        : null,
    [t],
  );

  const city = useCallback(
    (value: string | null) => {
      if (!value) return '';
      const known = CITIES.find((c) => c.value === value);
      return known ? t(`city.${known.key}`) : value;
    },
    [t],
  );

  const district = useCallback(
    (cityValue: string | null, key: string) =>
      t(`district.${key as DistrictKey}`, { defaultValue: key, city: city(cityValue) }),
    [t, city],
  );

  /** «Ташкент · Чиланзарский» for lists; «—» while neither is set. */
  const place = useCallback(
    (b: Pick<Branch, 'city' | 'district'>) =>
      joinMeta(city(b.city), b.district && district(b.city, b.district)) || '—',
    [city, district],
  );

  return { hours, hoursList, reason, city, district, place };
}
