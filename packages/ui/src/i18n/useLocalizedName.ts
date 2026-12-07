import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { LocalizedName } from '../domain/merchantCategories';
import { languageConfig } from './languages';

/** Picks the interface-language variant of a reference name (RU and O‘Z come from the API). */
export function useLocalizedName() {
  const { i18n } = useTranslation();
  const lang = languageConfig(i18n.language).code as keyof LocalizedName;
  return useCallback((name: LocalizedName) => name[lang] ?? name.ru, [lang]);
}
