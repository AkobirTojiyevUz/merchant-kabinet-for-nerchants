import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

/**
 * What the page signs comes from our backend, which talks to E-IMZO-SERVER:
 * a challenge from `/frontend/challenge` (checked later by `/backend/auth`), or the exact
 * text of a document (checked later by `/frontend/timestamp/pkcs7` + `/backend/pkcs7/verify/attached`).
 * See docs/e-imzo.md.
 */
export const edsApi = {
  /** The backend answers with `Cache-Control: no-store`: a challenge is single-use (2 min TTL). */
  challenge: () => unwrap(http.get<{ challenge: string }>('/eds/challenge')),
  document: (items: string[]) => unwrap(http.post<{ document: string }>('/eds/documents', { items })),
};
