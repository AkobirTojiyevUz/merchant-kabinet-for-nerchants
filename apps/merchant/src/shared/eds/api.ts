import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ISODate, InstallmentTerm, ProductCode } from '@/shared/types/domain';
import type { SignDocument } from './useSignature';

/**
 * Actions the owner confirms with E-IMZO. `params` must equal the fields of the action request
 * itself (list order aside): the server binds the document to them and compares on submit.
 */
export type SigningAction =
  | { action: 'offerSign'; params: { offerId: string } }
  | {
      action: 'productChange';
      params: { action: 'connect' | 'disable'; product: ProductCode; tids: string[]; terms?: InstallmentTerm[] };
    }
  | {
      action: 'conditionChange';
      params: {
        tid: string;
        product: ProductCode;
        op: 'add' | 'remove' | 'swap';
        term: InstallmentTerm;
        newTerm?: InstallmentTerm;
      };
    }
  | { action: 'terminalsConnect'; params: { tids: string[]; products: ProductCode[]; branchId: number | null } }
  | { action: 'ownerChange'; params: { previousOwner: 'manager' | 'disabled' } };

/** What an action request carries after signing. */
export interface SignedAction {
  signingDocumentId: string;
  /** Attached PKCS#7 over the document text, base64. */
  signature: string;
}

interface ActionDocument {
  id: string;
  text: string;
  expiresAt: ISODate;
}

/**
 * What the page signs comes from our backend, which talks to E-IMZO-SERVER: a challenge for
 * sign-in and registration, or the canonical text of an action (valid 10 minutes, single use).
 * See docs/e-imzo.md.
 */
export const edsApi = {
  /** The backend answers with `Cache-Control: no-store`: a challenge is single-use (2 min TTL). */
  challenge: (): Promise<SignDocument> =>
    unwrap(http.get<{ challenge: string }>('/eds/challenge')).then((r) => ({ id: null, text: r.challenge })),

  actionDocument: (merchantId: string, signing: SigningAction): Promise<SignDocument> =>
    unwrap(http.post<ActionDocument>(merchantPath(merchantId, '/signing-documents'), signing)).then((doc) => ({
      id: doc.id,
      text: doc.text,
    })),
};

/**
 * Request config for a signed action: the document id is a fresh UUID per signature, so it is the
 * natural `Idempotency-Key` — a repeat of this request is answered with the first result.
 */
export const signedRequest = (signed: SignedAction) => ({
  headers: { 'Idempotency-Key': signed.signingDocumentId },
});
