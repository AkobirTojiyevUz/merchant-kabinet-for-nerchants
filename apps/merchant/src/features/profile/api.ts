import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';

export interface LocalizedName {
  ru: string;
  uz: string;
}

export interface Category {
  id: string;
  name: LocalizedName;
}

export interface MerchantProfile {
  legalName: string;
  tradeName: string;
  category: string;
  site: string | null;
  email: string | null;
  phone: string;
  logo: { status: 'none' | 'review' | 'ok' | 'rejected'; url: string | null };
  /** Branches buyers currently see, for the app preview. */
  visibleBranches: { shortName: string; weekdays: string }[];
}

export type ProfileInput = Pick<MerchantProfile, 'tradeName' | 'category' | 'site' | 'email'>;

export interface Material {
  id: 'entranceSticker' | 'cashDeskSticker' | 'termsPlate' | 'leaflet' | 'cashierGuide';
  format: 'A4' | 'A5' | 'A6';
}

export const profileApi = {
  get: (m: string) => unwrap(http.get<MerchantProfile>(merchantPath(m, '/profile'))),
  update: (m: string, input: ProfileInput) =>
    unwrap(http.put<MerchantProfile>(merchantPath(m, '/profile'), input)),
  uploadLogo: (m: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap(http.post<MerchantProfile['logo']>(merchantPath(m, '/profile/logo'), form));
  },
  categories: () => unwrap(http.get<Category[]>('/categories')),
  materials: () => unwrap(http.get<Material[]>('/materials')),
};

export const profileKeys = {
  profile: (m: string) => ['profile', m] as const,
};

export const profileQueries = {
  profile: (m: string) =>
    queryOptions({ queryKey: profileKeys.profile(m), queryFn: () => profileApi.get(m) }),
  categories: () =>
    queryOptions({ queryKey: ['categories'], queryFn: profileApi.categories, staleTime: 30 * 60_000 }),
  materials: () =>
    queryOptions({ queryKey: ['materials'], queryFn: profileApi.materials, staleTime: 30 * 60_000 }),
};

export const materialUrl = (id: string) => `/materials/${id}.pdf`;
