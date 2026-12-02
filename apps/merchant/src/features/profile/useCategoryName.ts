import { useQuery } from '@tanstack/react-query';
import { languageConfig } from '@uzcard/ui';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { profileQueries, type LocalizedName } from './api';

/** Picks the name for the interface language (reference data carries RU and O‘Z). */
export function useLocalizedName() {
  const { i18n } = useTranslation();
  const lang = languageConfig(i18n.language).code as keyof LocalizedName;
  return useCallback((name: LocalizedName) => name[lang] ?? name.ru, [lang]);
}

export function useCategoryName() {
  const categories = useQuery(profileQueries.categories());
  const localized = useLocalizedName();
  return useCallback(
    (id: string) => {
      const found = categories.data?.find((c) => c.id === id);
      return found ? localized(found.name) : id;
    },
    [categories.data, localized],
  );
}
