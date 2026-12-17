/** `domain=KEY,domain=KEY` → { domain: KEY }. Keys are bound to their domain, so they are not secrets. */
const parseApiKeys = (raw: string | undefined) =>
  Object.fromEntries(
    (raw ?? '')
      .split(',')
      .map((pair) => pair.trim().split('='))
      .filter((pair): pair is [string, string] => pair.length === 2 && !!pair[0] && !!pair[1]),
  );

export const env = {
  /** MERCHANT-BFF on the same origin: `https://merchant-cabinet.qrpay.uz/api/v1/...` (refresh cookie included). */
  apiUrl: import.meta.env.VITE_API_URL || '/api/v1',
  /** E-IMZO API-KEYs issued by НИЦ НТ for production domains; localhost keys are built in. */
  eimzoApiKeys: parseApiKeys(import.meta.env.VITE_EIMZO_API_KEYS),
  /** Yandex Maps JS API key, bound to the site's domains (not a secret); empty works for development. */
  yandexMapsApiKey: import.meta.env.VITE_YANDEX_MAPS_API_KEY ?? '',
} as const;

/** Parts the backend has not opened yet (they answer 503): hidden until switched on here. */
export const features = {
  /** Support chat; until then the cabinet shows the support phone and Telegram. */
  supportChat: false,
} as const;
