import { createContext, use } from 'react';
import { EdsError } from './client';

/** Text handed to E-IMZO, exactly as the server issued it. */
export interface SignDocument {
  /** Signing document id for an action; null for a challenge. */
  id: string | null;
  text: string;
  /** `base64` — `text` already holds the bytes to sign (registration application). */
  encoding?: 'text' | 'base64';
}

export interface SignRequest {
  /** Lines shown under «Что подписываете»: the user's summary of the action. */
  items: string[];
  title?: string;
  /** Restrict keys to this STIR or, for a sole proprietor, PINFL (the owner signs only with their key). */
  taxId?: string;
  /**
   * Fetches the text to sign once a key is chosen, so a 10-minute document is never stale:
   * an E-IMZO-SERVER challenge, or the server's document for an action.
   */
  document: () => Promise<SignDocument>;
}

export interface SignResult {
  /** Attached PKCS#7, base64. */
  signature: string;
  certificateId: string;
  /** Id of the signed document (null for a challenge). */
  documentId: string | null;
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
    case 'blocked':
      return 'eds.blocked';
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
