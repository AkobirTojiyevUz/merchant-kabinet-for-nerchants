import dayjs from 'dayjs';
import i18n, { type Resource } from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import ruUi from '../locales/ru/ui.json';
import uzUi from '../locales/uz/ui.json';
import { DEFAULT_LANGUAGE, LANGUAGES, languageConfig } from './languages';

export const uiResources = { ru: { ui: ruUi }, uz: { ui: uzUi } } as const;

interface Options {
  /** App namespaces per language: `{ ru: { common, auth, … }, uz: { … } }` */
  resources: Resource;
  defaultNS: string;
  /** localStorage key that remembers the user's choice */
  storageKey: string;
}

/**
 * Initialises the shared i18next instance: merges the UI-kit namespace,
 * detects the language and keeps dayjs / <html lang> in sync.
 */
export function createI18n({ resources, defaultNS, storageKey }: Options) {
  const merged: Resource = {};
  for (const { code } of LANGUAGES) {
    merged[code] = { ...uiResources[code], ...resources[code] };
  }

  i18n.on('languageChanged', (lng) => {
    const lang = languageConfig(lng);
    dayjs.locale(lang.dayjs);
    document.documentElement.lang = lang.code;
  });

  void i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: merged,
      fallbackLng: DEFAULT_LANGUAGE,
      supportedLngs: LANGUAGES.map((l) => l.code),
      nonExplicitSupportedLngs: true,
      defaultNS,
      ns: Object.keys(merged[DEFAULT_LANGUAGE]),
      interpolation: { escapeValue: false },
      detection: {
        order: ['localStorage', 'navigator'],
        lookupLocalStorage: storageKey,
        caches: ['localStorage'],
      },
    });

  return i18n;
}
