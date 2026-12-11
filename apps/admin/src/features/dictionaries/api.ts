import { queryOptions } from '@tanstack/react-query';
import type { Approval } from '@/features/approvals/types';
import type { OfferDocument, ProductCode } from '@/shared/types/domain';
import type {
  CategoryGroupRow,
  CategoryRow,
  InnStopEntry,
  LocalizedText,
  MccEntry,
  NewOfferVersion,
  NewSubcategory,
  NotificationSettings,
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
  withdrawOffer: (versionId: string) => unwrap(http.post<Approval>(`/offer-versions/${versionId}/withdraw`)),

  products: () => unwrap(http.get<Product[]>('/products')),
  setProductVisible: ({ code, visible }: { code: ProductCode; visible: boolean }) =>
    unwrap(http.post<Approval>(`/products/${code}/storefront`, { visible })),

  mcc: () => unwrap(http.get<MccEntry[]>('/mcc-stoplist')),
  addMcc: (entry: Pick<MccEntry, 'code' | 'description'>) =>
    unwrap(http.post<MccEntry>('/mcc-stoplist', entry)),
  setMccEnabled: ({ code, enabled }: Pick<MccEntry, 'code' | 'enabled'>) =>
    unwrap(http.patch<MccEntry>(`/mcc-stoplist/${code}`, { enabled })),
  removeMcc: (code: string) => unwrap(http.delete<void>(`/mcc-stoplist/${code}`)),

  innStoplist: () => unwrap(http.get<InnStopEntry[]>('/inn-stoplist')),
  addInn: (entry: Pick<InnStopEntry, 'inn' | 'reason'>) =>
    unwrap(http.post<InnStopEntry>('/inn-stoplist', entry)),
  removeInn: (inn: string) => unwrap(http.delete<void>(`/inn-stoplist/${inn}`)),

  categories: () => unwrap(http.get<CategoryGroupRow[]>('/merchant-categories')),
  addCategory: (input: NewSubcategory) => unwrap(http.post<CategoryRow>('/merchant-categories', input)),
  updateCategory: ({ key, input }: { key: string; input: SubcategoryInput }) =>
    unwrap(http.put<CategoryRow>(`/merchant-categories/${key}`, input)),
  removeCategory: (key: string) => unwrap(http.delete<void>(`/merchant-categories/${key}`)),
  setCategoryHidden: ({ key, hidden }: Pick<CategoryRow, 'key' | 'hidden'>) =>
    unwrap(http.patch<CategoryRow>(`/merchant-categories/${key}/visibility`, { hidden })),

  templates: () => unwrap(http.get<NotificationTemplate[]>('/notification-templates')),
  updateTemplate: (event: NotificationEvent, text: LocalizedText) =>
    unwrap(http.put<NotificationTemplate>(`/notification-templates/${event}`, { text })),
  updateNotification: ({ event, ...settings }: NotificationSettings & { event: NotificationEvent }) =>
    unwrap(http.patch<NotificationTemplate>(`/notification-templates/${event}/settings`, settings)),
};

export const dictionaryKeys = {
  all: ['dictionaries'] as const,
  offers: (document: OfferDocument) => [...dictionaryKeys.all, 'offers', document] as const,
  products: () => [...dictionaryKeys.all, 'products'] as const,
  mcc: () => [...dictionaryKeys.all, 'mcc'] as const,
  inn: () => [...dictionaryKeys.all, 'inn'] as const,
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
  inn: () => queryOptions({ queryKey: dictionaryKeys.inn(), queryFn: dictionariesApi.innStoplist }),
  categories: () =>
    queryOptions({ queryKey: dictionaryKeys.categories(), queryFn: dictionariesApi.categories }),
  templates: () => queryOptions({ queryKey: dictionaryKeys.templates(), queryFn: dictionariesApi.templates }),
};
