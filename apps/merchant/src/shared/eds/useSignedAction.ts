import { useMutation } from '@tanstack/react-query';
import { describeError, feedback } from '@uzcard/ui';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { edsApi, type SignedAction, type SigningAction } from './api';
import { isSignCancelled, useSignature } from './useSignature';

interface Options<TVars, TResult> {
  /** The action and its fields — the same values `run` sends. */
  signing: (vars: TVars) => SigningAction;
  /** Summary shown in the signature dialog. */
  items: (vars: TVars) => string[];
  run: (vars: TVars, signed: SignedAction) => Promise<TResult>;
  onSuccess?: (result: TResult, vars: TVars) => unknown;
}

/**
 * Signed action of the selected entity: the server issues the document once a key is chosen,
 * E-IMZO signs its text unchanged, the request goes with `signingDocumentId` + `signature`.
 * A failed request needs a new document, so every attempt starts from the dialog again.
 * Closing the dialog is not an error and shows nothing.
 */
export function useSignedAction<TVars, TResult>({ signing, items, run, onSuccess }: Options<TVars, TResult>) {
  const { sign } = useSignature();
  const { membership } = useSession();
  const merchantId = useMerchantId();

  return useMutation({
    meta: { silent: true },
    mutationFn: async (vars: TVars) => {
      const action = signing(vars);
      const { signature, documentId } = await sign({
        items: items(vars),
        taxId: membership?.inn,
        document: () => edsApi.actionDocument(merchantId, action),
      });
      return run(vars, { signingDocumentId: documentId!, signature });
    },
    onSuccess,
    onError: (error) => {
      if (!isSignCancelled(error)) feedback.error(describeError(error));
    },
  });
}
