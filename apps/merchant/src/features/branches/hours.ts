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

/** "Пн–Пт 10:00–21:00 · Сб 10:00–21:00 · Вс выходной"; `null` when nothing is filled. */
export function hoursSummary(hours: Hours, labels: Record<Weekday, string>, dayOff: string) {
  const parts = WEEKDAYS.filter((day) => hours[day]).map(
    (day) => `${labels[day]} ${hours[day] === DAY_OFF ? dayOff : hours[day]}`,
  );
  return parts.length ? parts.join(' · ') : null;
}
