import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import i18n from 'i18next';
import { languageConfig } from '../i18n/languages';

dayjs.extend(utc);
dayjs.extend(timezone);

/** ISO 8601 in UTC, as the backend sends it (`2026-12-17T03:12:00Z`). */
export type ISODate = string;

/** Business days, periods and every time on screen follow Tashkent, whatever the browser's zone. */
export const TIME_ZONE = 'Asia/Tashkent';

/** A backend instant as Tashkent wall-clock time. */
export const inTashkent = (value: ISODate) => dayjs.utc(value).tz(TIME_ZONE);

const PATTERNS = {
  date: 'DD.MM.YYYY',
  dateTime: 'DD.MM.YYYY HH:mm',
  short: 'DD.MM HH:mm',
  time: 'HH:mm',
  dayMonth: 'DD.MM',
} as const;

export function formatDate(value: ISODate | null | undefined, pattern: keyof typeof PATTERNS = 'date') {
  return value ? inTashkent(value).format(PATTERNS[pattern]) : '—';
}

/** Money travels in tiyin (integer); the UI shows sum. */
export const tiyinToSum = (tiyin: number) => tiyin / 100;

export function formatNumber(value: number) {
  return new Intl.NumberFormat(languageConfig(i18n.language).intl).format(value);
}

/** 301234567 → 301 234 567; a PINFL (14 digits) and a masked number are shown as they came. */
export const formatInn = (inn: string) => {
  const digits = inn.replace(/[\s-]/g, '');
  return /^\d{9}$/.test(digits) ? digits.replace(/(\d{3})(?=\d)/g, '$1 ') : digits;
};

/** 998901234567 → +998 90 123 45 67 */
export function formatPhone(phone: string) {
  const d = phone.replace(/\D/g, '');
  const m = /^(998)(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(d);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}` : phone;
}

/** 998901234567 → +998 90 *** ** 67 */
export function maskPhone(phone: string) {
  const d = phone.replace(/\D/g, '');
  return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} *** ** ${d.slice(10)}` : phone;
}

/** Live input mask: keeps "+998 XX XXX XX XX" while the user types. */
export function phoneInputMask(raw: string) {
  const digits = raw
    .replace(/\D/g, '')
    .replace(/^(?!998)/, '998')
    .slice(0, 12);
  const parts = [
    digits.slice(0, 3),
    digits.slice(3, 5),
    digits.slice(5, 8),
    digits.slice(8, 10),
    digits.slice(10, 12),
  ];
  return `+${parts.filter(Boolean).join(' ')}`;
}

export const UZ_PHONE_PATTERN = /^\+?998[\s-]?[2-9]\d[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;

export const normalizePhone = (phone: string) => phone.replace(/\D/g, '');

export const isCompletePhone = (phone: string) => normalizePhone(phone).length === 12;

/** Amounts come from the backend in tiyin-free sums; shown as "5 000 000 сум". */
export function formatMoney(value: number, currency: string) {
  return `${formatNumber(Math.round(value))} ${currency}`;
}

/** Backend amount (tiyin) as "5 000 000 сум". */
export const formatTiyin = (tiyin: number, currency: string) => formatMoney(tiyinToSum(tiyin), currency);

/** Secondary line «a · b · c»: missing parts (null, '', false) are left out, not printed as "null". */
export const joinMeta = (...parts: (string | number | null | undefined | false)[]) =>
  parts.filter((p) => p !== null && p !== undefined && p !== false && p !== '').join(' · ');

/** 503 912 000 → "503,9 млн" style short numbers for KPI tiles. */
export function formatCompact(value: number) {
  const { intl, compactUnits } = languageConfig(i18n.language);
  if (!compactUnits)
    return new Intl.NumberFormat(intl, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  const [size, unit] = compactUnits.find(([size]) => Math.abs(value) >= size) ?? [1, ''];
  const short = new Intl.NumberFormat(intl, { maximumFractionDigits: 1 }).format(value / size);
  return unit ? `${short} ${unit}` : short;
}
