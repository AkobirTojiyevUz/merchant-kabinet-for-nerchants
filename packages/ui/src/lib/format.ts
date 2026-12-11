import dayjs from 'dayjs';
import i18n from 'i18next';
import { languageConfig } from '../i18n/languages';

export type ISODate = string;

const PATTERNS = {
  date: 'DD.MM.YYYY',
  dateTime: 'DD.MM.YYYY HH:mm',
  short: 'DD.MM HH:mm',
} as const;

export function formatDate(value: ISODate | null | undefined, pattern: keyof typeof PATTERNS = 'date') {
  return value ? dayjs(value).format(PATTERNS[pattern]) : '—';
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat(languageConfig(i18n.language).intl).format(value);
}

/** 301234567 → 301 234 567 */
export const formatInn = (inn: string) => inn.replace(/\D/g, '').replace(/(\d{3})(?=\d)/g, '$1 ');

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

export const UZ_PHONE_PATTERN = /^\+?998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;

export const normalizePhone = (phone: string) => phone.replace(/\D/g, '');

export const isCompletePhone = (phone: string) => normalizePhone(phone).length === 12;

/** Amounts come from the backend in tiyin-free sums; shown as "5 000 000 сум". */
export function formatMoney(value: number, currency: string) {
  return `${formatNumber(Math.round(value))} ${currency}`;
}

/** 503 912 000 → "503,9 млн" style short numbers for KPI tiles. */
export function formatCompact(value: number) {
  const { intl, compactUnits } = languageConfig(i18n.language);
  if (!compactUnits)
    return new Intl.NumberFormat(intl, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  const [size, unit] = compactUnits.find(([size]) => Math.abs(value) >= size) ?? [1, ''];
  const short = new Intl.NumberFormat(intl, { maximumFractionDigits: 1 }).format(value / size);
  return unit ? `${short} ${unit}` : short;
}
