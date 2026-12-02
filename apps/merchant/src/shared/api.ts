import { createHttp, createTokenStore, downloadFile as download } from '@uzcard/ui';
import { env } from '@/config/env';

export const tokens = createTokenStore('uzcard-merchant.token');

export const http = createHttp(env.apiUrl, tokens);

/** Authenticated file download (offers, reports, materials, exports). */
export const downloadFile = (url: string, fileName: string, params?: Record<string, unknown>) =>
  download(http, url, fileName, params);

/** `/merchants/{id}/…` — every cabinet call is scoped to the selected legal entity. */
export const merchantPath = (merchantId: string, path = '') => `/merchants/${merchantId}${path}`;

const MERCHANT_KEY = 'uzcard-merchant.entity';

/** Remembers the last selected legal entity between visits. */
export const lastMerchant = {
  get: () => {
    try {
      return window.localStorage.getItem(MERCHANT_KEY);
    } catch {
      return null;
    }
  },
  set: (id: string) => {
    try {
      window.localStorage.setItem(MERCHANT_KEY, id);
    } catch {
      /* private mode: the choice lasts for this session only */
    }
  },
};
