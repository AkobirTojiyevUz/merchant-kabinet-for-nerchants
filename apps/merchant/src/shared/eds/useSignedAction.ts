import { useMutation } from '@tanstack/react-query';
import { ApiError, describeError, feedback } from '@uzcard/ui';
import { useRef } from 'react';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { edsApi, type SignedAction, type SigningAction } from './api';
import { DOCUMENT_LIFETIME_MS, isSignCancelled, useSignature } from './useSignature';

/**
 * Whether the signed document can be sent again: a refusal of the action (409, 422) does not use it
 * up, and after a lost or failed answer the same `Idempotency-Key` continues a half-done connection.
 * A refusal of the document, the signature or the signer needs a new signature.
 */
const isReusable = (error: unknown) =>
  error instanceof ApiError &&
  (error.status === 0 || error.status === 409 || error.status === 422 || error.status >= 500) &&
  !/SIGN|CERTIFICATE|OWNER|IDEMPOTENCY_KEY_REUSED/.test(error.tag);

interface Options<TVars, TResult> {
  /** The action and its fields — the same values `run` sends. */
  signing: (vars: TVars) => SigningAction;
  /** Summary shown in the signature dialog. */
  items: (vars: TVars) => string[];
  run: (vars: TVars, signed: SignedAction) => Promise<TResult>;
  onSuccess?: (result: TResult, vars: TVars) => unknown;
}

/**
 * Signed action of the selected entity: the server issues the document when the dialog opens,
 * E-IMZO signs its text unchanged, the request goes with `signingDocumentId` + `signature`.
 * The dialog shows that text. Repeating the same action after a refusal sends the signature already
 * made, see `isReusable`; anything else starts from the dialog again.
 * Closing the dialog is not an error and shows nothing.
 */
export function useSignedAction<TVars, TResult>({ signing, items, run, onSuccess }: Options<TVars, TResult>) {
  const { sign } = useSignature();
  const { membership } = useSession();
  const merchantId = useMerchantId();
  const unused = useRef<{ key: string; signed: SignedAction; at: number } | null>(null);

  return useMutation({
    meta: { silent: true },
    mutationFn: async (vars: TVars) => {
      const key = JSON.stringify([merchantId, vars]);
      let current = unused.current;
      unused.current = null;
      if (current?.key !== key || Date.now() - current.at > DOCUMENT_LIFETIME_MS) {
        const action = signing(vars);
        const { signature, documentId, documentAt } = await sign({
          items: items(vars),
          taxId: membership?.inn,
          document: () => edsApi.actionDocument(merchantId, action),
          showDocument: true,
        });
        current = { key, signed: { signingDocumentId: documentId!, signature }, at: documentAt };
      }
      try {
        return await run(vars, current.signed);
      } catch (error) {
        if (isReusable(error)) unused.current = current;
        throw error;
      }
    },
    onSuccess,
    onError: (error) => {
      if (!isSignCancelled(error)) feedback.error(describeError(error));
    },
  });
}
