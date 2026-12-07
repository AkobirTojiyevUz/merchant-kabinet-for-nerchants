import { queryOptions } from '@tanstack/react-query';
import type { Approval } from '@/features/approvals/types';
import type { OfferDocument } from '@/shared/types/domain';
import type {
  CategoryGroupRow,
  CategoryRow,
  LocalizedText,
  MccEntry,
  NewOfferVersion,
  NewSubcategory,
  SubcategoryInput,
  NotificationEvent,
  NotificationTemplate,
  OfferVersion,
  Product,
} from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

function offerForm({ version, effectiveFrom, signDays, file }: NewOfferVersion) {
  const body = new FormData();
  body.append('version', version);
  body.append('effectiveFrom', effectiveFrom);
  body.append('signDays', String(signDays));
  body.append('file', file);
  return body;
}

export const dictionariesApi = {
  offerVersions: (document: OfferDocument) =>
    unwrap(http.get<OfferVersion[]>(`/offers/${document}/versions`)),
  publishOffer: (document: OfferDocument, draft: NewOfferVersion) =>
    unwrap(http.post<Approval>(`/offers/${document}/versions`, offerForm(draft))),

  products: () => unwrap(http.get<Product[]>('/products')),

  mcc: () => unwrap(http.get<MccEntry[]>('/mcc-stoplist')),
  addMcc: (entry: Pick<MccEntry, 'code' | 'description'>) =>
    unwrap(http.post<MccEntry>('/mcc-stoplist', entry)),
  removeMcc: (code: string) => unwrap(http.delete<void>(`/mcc-stoplist/${code}`)),

  categories: () => unwrap(http.get<CategoryGroupRow[]>('/merchant-categories')),
  addCategory: (input: NewSubcategory) => unwrap(http.post<CategoryRow>('/merchant-categories', input)),
  updateCategory: ({ key, input }: { key: string; input: SubcategoryInput }) =>
    unwrap(http.put<CategoryRow>(`/merchant-categories/${key}`, input)),
  removeCategory: (key: string) => unwrap(http.delete<void>(`/merchant-categories/${key}`)),

  templates: () => unwrap(http.get<NotificationTemplate[]>('/notification-templates')),
  updateTemplate: (event: NotificationEvent, text: LocalizedText) =>
    unwrap(http.put<NotificationTemplate>(`/notification-templates/${event}`, { text })),
};

export const dictionaryKeys = {
  all: ['dictionaries'] as const,
  offers: (document: OfferDocument) => [...dictionaryKeys.all, 'offers', document] as const,
  products: () => [...dictionaryKeys.all, 'products'] as const,
  mcc: () => [...dictionaryKeys.all, 'mcc'] as const,
  categories: () => [...dictionaryKeys.all, 'categories'] as const,
  templates: () => [...dictionaryKeys.all, 'templates'] as const,
};

export const dictionaryQueries = {
  offers: (document: OfferDocument) =>
    queryOptions({
      queryKey: dictionaryKeys.offers(document),
      queryFn: () => dictionariesApi.offerVersions(document),
    }),
  products: () => queryOptions({ queryKey: dictionaryKeys.products(), queryFn: dictionariesApi.products }),
  mcc: () => queryOptions({ queryKey: dictionaryKeys.mcc(), queryFn: dictionariesApi.mcc }),
  categories: () =>
    queryOptions({ queryKey: dictionaryKeys.categories(), queryFn: dictionariesApi.categories }),
  templates: () => queryOptions({ queryKey: dictionaryKeys.templates(), queryFn: dictionariesApi.templates }),
};
