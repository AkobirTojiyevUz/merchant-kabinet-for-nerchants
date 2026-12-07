import { queryOptions, useQuery } from '@tanstack/react-query';
import { findSubcategory, unwrap, useLocalizedName, type MerchantCategoryGroup } from '@uzcard/ui';
import { useCallback } from 'react';
import { http } from '@/shared/api';

/** «Категории мерчантов» reference — public, so registration can use it before sign-in. */
export const categoryQueries = {
  list: () =>
    queryOptions({
      queryKey: ['merchant-categories'],
      queryFn: () => unwrap(http.get<MerchantCategoryGroup[]>('/merchant-categories')),
      staleTime: 30 * 60_000,
    }),
};

/** Resolves a stored subcategory key to the catalogue entry and its display name. */
export function useSubcategory() {
  const { data } = useQuery(categoryQueries.list());
  const localized = useLocalizedName();
  return useCallback(
    (key: string) => {
      const found = data ? findSubcategory(data, key) : undefined;
      return found
        ? { ...found, name: localized(found.subcategory.name), groupName: localized(found.group.name) }
        : undefined;
    },
    [data, localized],
  );
}
