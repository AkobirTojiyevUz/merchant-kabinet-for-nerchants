import type { Hours, Weekday } from '@/shared/types/entities';

export const WEEKDAYS: readonly Weekday[] = ['weekdays', 'saturday', 'sunday'];

export const DAY_OFF = 'off';

const RANGE = /^([01]\d|2[0-3]):([0-5]\d)\s*[–—-]\s*([01]\d|2[0-3]):([0-5]\d)$/;

/** "9:00-20:00" → "09:00–20:00"; empty and "off" pass through. */
export function normalizeRange(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed === DAY_OFF) return trimmed;
  const padded = trimmed.replace(/\b(\d):/g, '0$1:');
  const m = RANGE.exec(padded);
  return m ? `${m[1]}:${m[2]}–${m[3]}:${m[4]}` : trimmed;
}

export const isValidRange = (value: string) =>
  !value || value === DAY_OFF || RANGE.test(normalizeRange(value));

export const hoursValid = (hours: Hours) => WEEKDAYS.every((day) => isValidRange(hours[day]));

export const emptyHours = (): Hours => ({ weekdays: '', saturday: '', sunday: DAY_OFF });

export type DayLabel = Weekday | 'monSat' | 'daily';

/**
 * Short schedule with equal days merged: "Ежедневно 10:00–21:00",
 * "Пн–Сб 09:00–20:00 · Вс выходной"; `null` when nothing is filled.
 */
export function hoursSummary(hours: Hours, labels: Record<DayLabel, string>, dayOff: string) {
  const { weekdays, saturday, sunday } = hours;
  const groups: [DayLabel, string][] =
    weekdays && weekdays === saturday && saturday === sunday
      ? [['daily', weekdays]]
      : weekdays && weekdays === saturday
        ? [
            ['monSat', weekdays],
            ['sunday', sunday],
          ]
        : WEEKDAYS.map((day) => [day, hours[day]]);
  const parts = groups
    .filter(([, value]) => value)
    .map(([label, value]) => `${labels[label]} ${value === DAY_OFF ? dayOff : value}`);
  return parts.length ? parts.join(' · ') : null;
}
