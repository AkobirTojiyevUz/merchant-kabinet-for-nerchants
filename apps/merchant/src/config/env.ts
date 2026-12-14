/** `domain=KEY,domain=KEY` → { domain: KEY }. Keys are bound to their domain, so they are not secrets. */
const parseApiKeys = (raw: string | undefined) =>
  Object.fromEntries(
    (raw ?? '')
      .split(',')
      .map((pair) => pair.trim().split('='))
      .filter((pair): pair is [string, string] => pair.length === 2 && !!pair[0] && !!pair[1]),
  );

export const env = {
  apiUrl: import.meta.env.VITE_API_URL || '/api/v1',
  useMocks: import.meta.env.VITE_API_MOCK === 'true',
  /** With the mock API: `eimzo` signs with the real E-IMZO on this computer instead of demo keys. */
  realEdsWithMocks: import.meta.env.VITE_EDS === 'eimzo',
  /** E-IMZO API-KEYs issued by НИЦ НТ for production domains; localhost keys are built in. */
  eimzoApiKeys: parseApiKeys(import.meta.env.VITE_EIMZO_API_KEYS),
} as const;
