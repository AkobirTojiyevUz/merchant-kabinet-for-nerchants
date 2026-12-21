import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Branch, BranchPublication, Hours } from '@/shared/types/entities';
import { joinMeta } from '@uzcard/ui';
import { hoursLines, WEEKDAYS, type DayLabel } from './hours';

/** City reference values as the backend stores them, with their translation keys. */
export const CITIES = [
  // «Ташкентская область» / «Toshkent viloyati» is another place than the city
  {
    value: 'Ташкент',
    key: 'tashkent',
    match: /ташкент(?!ск)|тошкент(?! вилоят)|toshkent(?! viloyat)|tashkent(?! region)/i,
  },
  { value: 'Самарканд', key: 'samarkand', match: /самарканд|самарқанд|samarqand|samarkand/i },
  { value: 'Бухара', key: 'bukhara', match: /бухар|бухоро|buxoro|bukhara/i },
  { value: 'Наманган', key: 'namangan', match: /наманган|namangan/i },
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

/** How a Tashkent district is written in a geocoder address: Russian, Uzbek Cyrillic and Latin. */
const DISTRICT_NAMES: Record<(typeof TASHKENT_DISTRICTS)[number], RegExp> = {
  almazar: /алмазар|олмазор|olmazor|almazar/i,
  bektemir: /бектемир|bektemir/i,
  mirabad: /мирабад|миробод|mirobod|mirabad/i,
  mirzo_ulugbek: /улугбек|улуғбек|ulug.?bek/i,
  sergeli: /сергел|sergel/i,
  uchtepa: /учтеп|uchtep/i,
  chilanzar: /чиланзар|чилонзор|chilonzor|chilanzar/i,
  shaykhantakhur: /шайхант|шайхонт|shayxont|shaykhant/i,
  yunusabad: /юнусабад|юнусобод|yunusobod|yunusabad/i,
  yakkasaray: /яккасара|яккасаро|yakkasaro|yakkasara/i,
  yashnabad: /яшнабад|яшнобод|yashnobod|yashnabad/i,
  yangihayot: /янгихаёт|янгиҳаёт|yangihayot|yangixayot/i,
};

export interface PinPlace {
  /** A `CITIES` value, or null when the address names none of them. */
  city: string | null;
  /** Only for Tashkent, where the address names the district. */
  district: DistrictKey | null;
}

/** City and district read from the address the map pin resolved to. */
export function placeFromAddress(address: string): PinPlace {
  const city = CITIES.find((c) => c.match.test(address))?.value ?? null;
  if (city !== CITIES[0].value) return { city, district: null };
  // the part that says «район» / «tumani» first: a street may carry another district's name
  const parts = address.split(',');
  const districtPart = parts.find((part) => /район|tuman|туман/i.test(part));
  const find = (text: string) => TASHKENT_DISTRICTS.find((key) => DISTRICT_NAMES[key].test(text)) ?? null;
  return { city, district: (districtPart ? find(districtPart) : null) ?? find(address) };
}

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
