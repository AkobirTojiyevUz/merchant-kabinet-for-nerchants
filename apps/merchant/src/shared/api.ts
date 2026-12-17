import { createHttp, createTokenStore, downloadFile as download, refreshSession } from '@uzcard/ui';
import { env } from '@/config/env';

export const tokens = createTokenStore('uzcard-merchant.token');

/**
 * Ids the BFF sends as int64 (`merchantId`, branch, photo, notification, sign-log ids) become strings:
 * the UI keeps every id as a string, as route params, URL filters and selects have them.
 * Requests turn them back with `numericId`.
 */
const ID_KEY = /^(id|.+Id|moveTerminalsTo)$/;
const ID_LIST_KEY = /^(.+Ids|scope)$/;

function normalizeIds(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeIds);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => {
      if (typeof v === 'number' && ID_KEY.test(key)) return [key, String(v)];
      if (Array.isArray(v) && ID_LIST_KEY.test(key))
        return [key, v.map((x: unknown) => (typeof x === 'number' ? String(x) : normalizeIds(x)))];
      return [key, normalizeIds(v)];
    }),
  );
}

export const http = createHttp(env.apiUrl, tokens, {
  refreshPath: '/auth/refresh',
  /** Wrong password or code answers 401 too; it is not an expired session. */
  noRefresh: /^\/(auth\/(login|eds|otp|password-reset|logout)|invites\/)/,
  transformData: normalizeIds,
});

/** Access token from the refresh cookie (new tab, reload after the token was dropped). */
export const restoreSession = () => refreshSession(http);

/** String id of the UI → int64 the BFF expects in request bodies. */
export const numericId = (id: string) => Number(id);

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
