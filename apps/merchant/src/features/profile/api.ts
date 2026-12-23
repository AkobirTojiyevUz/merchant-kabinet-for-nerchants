import { queryOptions } from '@tanstack/react-query';
import { ApiError, unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';

export interface MerchantProfile {
  legalName: string;
  tradeName: string;
  /** Subcategory key from «Категории мерчантов». */
  category: string;
  site: string | null;
  email: string | null;
  phone: string;
  /**
   * `status` — the latest upload; `url` — the approved logo (permanent public link), still the previous
   * one while a new upload is in review; null when none is approved or the file service is down.
   */
  logo: { status: 'none' | 'review' | 'ok' | 'rejected'; url: string | null };
  /** Branches buyers currently see, for the app preview. */
  visibleBranches: { shortName: string; weekdays: string }[];
}

export type ProfileInput = Pick<MerchantProfile, 'tradeName' | 'category' | 'site' | 'email'>;

/** Active installments the new category does not allow: `none` — no installments, `short` — only short ones. */
export interface CategoryConflict {
  installment: 'none' | 'short';
  /** `maxTerm`: the longest term allowed, months; for `short` only. */
  products: { code: string; maxTerm: number | null }[];
}

interface CategoryCheck {
  category: string;
  installment: 'full' | 'short' | 'none';
  confirmationRequired: boolean;
  products: CategoryConflict['products'];
}

/** The same conflict out of the 409 that refused to save the profile; null for any other error. */
export function conflictOf(error: unknown): CategoryConflict | null {
  if (!(error instanceof ApiError) || !error.is('CATEGORY_CHANGE_INSTALLMENT_CONFLICT')) return null;
  const { installment, products = '' } = error.params;
  return {
    installment: installment === 'short' ? 'short' : 'none',
    products: products
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean)
      .map((code) => ({ code, maxTerm: Number(error.params[`maxTerm.${code}`]) || null })),
  };
}

export const profileApi = {
  get: (m: string) => unwrap(http.get<MerchantProfile>(merchantPath(m, '/profile'))),
  /** What saving the profile with this category would conflict with; writes nothing. */
  categoryConflict: (m: string, category: string) =>
    unwrap(
      http.get<CategoryCheck>(merchantPath(m, '/profile/installment-conflicts'), { params: { category } }),
    ).then<CategoryConflict | null>(({ confirmationRequired, installment, products }) =>
      confirmationRequired && installment !== 'full' ? { installment, products } : null,
    ),
  /** `confirmInstallmentConflict`: the owner saw what the new category stops and agreed. */
  update: (m: string, input: ProfileInput & { confirmInstallmentConflict?: true }) =>
    unwrap(http.put<MerchantProfile>(merchantPath(m, '/profile'), input)),
  uploadLogo: (m: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap(http.post<MerchantProfile['logo']>(merchantPath(m, '/profile/logo'), form));
  },
};

export const profileKeys = {
  profile: (m: string) => ['profile', m] as const,
  categoryConflict: (m: string, category: string) => ['category-conflict', m, category] as const,
};

export const profileQueries = {
  profile: (m: string) =>
    queryOptions({ queryKey: profileKeys.profile(m), queryFn: () => profileApi.get(m) }),
  categoryConflict: (m: string, category: string) =>
    queryOptions({
      queryKey: profileKeys.categoryConflict(m, category),
      queryFn: () => profileApi.categoryConflict(m, category),
    }),
};
