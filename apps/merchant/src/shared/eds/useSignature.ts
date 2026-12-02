import { createContext, use } from 'react';
import { EdsError } from './client';

export interface SignRequest {
  /** Lines shown under «Что подписываете». They are also what the server puts into the challenge. */
  items: string[];
  title?: string;
  /** Restrict keys to this organisation (owner signs only with the entity's key). */
  inn?: string;
}

export interface SignResult {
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
