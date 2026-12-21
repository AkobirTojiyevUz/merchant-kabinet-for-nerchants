import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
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

export const profileApi = {
  get: (m: string) => unwrap(http.get<MerchantProfile>(merchantPath(m, '/profile'))),
  update: (m: string, input: ProfileInput) =>
    unwrap(http.put<MerchantProfile>(merchantPath(m, '/profile'), input)),
  uploadLogo: (m: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap(http.post<MerchantProfile['logo']>(merchantPath(m, '/profile/logo'), form));
  },
};

export const profileKeys = {
  profile: (m: string) => ['profile', m] as const,
};

export const profileQueries = {
  profile: (m: string) =>
    queryOptions({ queryKey: profileKeys.profile(m), queryFn: () => profileApi.get(m) }),
};
