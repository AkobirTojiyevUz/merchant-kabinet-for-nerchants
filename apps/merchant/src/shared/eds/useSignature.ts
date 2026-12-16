import { createContext, use } from 'react';
import { EdsError } from './client';

export interface SignRequest {
  /** Lines shown under «Что подписываете». For a document they are also what the server puts into it. */
  items: string[];
  title?: string;
  /** Restrict keys to this organisation (owner signs only with the entity's key). */
  inn?: string;
  /**
   * `auth` signs a one-time challenge of E-IMZO-SERVER (sign-in, registration start);
   * `document` signs the text the server prepared for an action (offers, terminals, owner change).
   */
  purpose?: 'auth' | 'document';
}

export interface SignResult {
  /** Attached PKCS#7, base64. */
  signature: string;
  certificateId: string;
}

export const SignatureContext = createContext<{ sign: (request: SignRequest) => Promise<SignResult> } | null>(
  null,
);

export function useSignature() {
  const ctx = use(SignatureContext);
  if (!ctx) throw new Error('useSignature must be used inside <SignatureProvider>');
  return ctx;
}

/** True when the user simply closed the dialog — callers should stay silent. */
export const isSignCancelled = (error: unknown) => error instanceof EdsError && error.code === 'cancelled';

/** `common` translation key explaining why E-IMZO could not be used. */
export function edsErrorKey(error: unknown) {
  if (!(error instanceof EdsError)) return 'eds.failed';
  switch (error.code) {
    case 'not_installed':
      return 'eds.notInstalled';
    case 'outdated':
      return 'eds.outdated';
    case 'api_key':
      return 'eds.apiKey';
    case 'no_response':
      return 'eds.noResponse';
    case 'wrong_password':
      return 'eds.wrongPassword';
    default:
      return 'eds.failed';
  }
}
