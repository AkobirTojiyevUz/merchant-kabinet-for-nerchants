import type { Locale } from 'antd/es/locale';
import ruRU from 'antd/locale/ru_RU';
import uzUZ from 'antd/locale/uz_UZ';
import 'dayjs/locale/ru';
import 'dayjs/locale/uz-latn';

export interface LanguageConfig {
  code: string;
  /** Short label for the switcher */
  label: string;
  /** Native name for menus */
  name: string;
  antd: Locale;
  dayjs: string;
  intl: string;
}

/**
 * The single list of supported languages. Adding one (e.g. Uzbek Cyrillic)
 * means adding an entry here and a folder of JSON files in each app.
 */
export const LANGUAGES = [
  { code: 'ru', label: 'RU', name: 'Русский', antd: ruRU, dayjs: 'ru', intl: 'ru-RU' },
  { code: 'uz', label: 'O‘Z', name: 'O‘zbekcha', antd: uzUZ, dayjs: 'uz-latn', intl: 'uz-Latn-UZ' },
] as const satisfies readonly LanguageConfig[];

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export const DEFAULT_LANGUAGE: LanguageCode = 'ru';

export const languageConfig = (code: string | undefined): LanguageConfig =>
  LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
