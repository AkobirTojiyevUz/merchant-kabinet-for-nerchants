import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeError, feedback, useAction } from '@uzcard/ui';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { sessionKeys, useMerchantId, useSession } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { terminalQueries, terminalsApi } from './api';
import { useProductName } from './labels';
import type { ChangeRequest, ConditionOp } from './types';

/** What the current user may do with terminals in the selected entity. */
export function useTerminalRights() {
  const { access, merchant } = useSession();
  const active = merchant?.status !== 'blocked';
  return {
    /** Retry, re-sync, select terminals (no signature needed). */
    manage: access.has('termManage') && active,
    /** Product and condition changes: manage + owner's E-IMZO signature. */
    change: access.has('termManage') && access.canSign && active,
    bindBranch: access.has('branches'),
    readOnlyNote: access.has('termManage') && !access.canSign,
  };
}

/** Everything that depends on terminal states: lists, cards, product summaries, menu badges. */
export function useRefreshTerminals() {
  const queryClient = useQueryClient();
  const merchantId = useMerchantId();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['terminals', merchantId] }),
        queryClient.invalidateQueries({ queryKey: ['products', merchantId] }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.context(merchantId) }),
      ]),
    [queryClient, merchantId],
  );
}

/**
 * Signs with the owner's key, then runs the request with the signature.
 * Closing the signature dialog is not an error and shows nothing.
 */
export function useSignedMutation<TVars, TResult>(options: {
  items: (vars: TVars) => string[];
  run: (vars: TVars, signature: string) => Promise<TResult>;
  success: (result: TResult, vars: TVars) => string;
}) {
  const { sign } = useSignature();
  const { membership } = useSession();
  const refresh = useRefreshTerminals();

  return useMutation({
    meta: { silent: true },
    mutationFn: async (vars: TVars) => {
      const { signature } = await sign({ items: options.items(vars), inn: membership?.inn });
      return options.run(vars, signature);
    },
    onSuccess: async (result, vars) => {
      feedback.success(options.success(result, vars));
      await refresh();
    },
    onError: (error) => {
      if (!isSignCancelled(error)) feedback.error(describeError(error));
    },
  });
}

export function useNewTerminals(enabled: boolean) {
  const merchantId = useMerchantId();
  return useQuery({ ...terminalQueries.fresh(merchantId), enabled });
}

export function useRetry() {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  return useAction(
    ({ tid, product }: { tid: string; product: ProductCode }) => terminalsApi.retry(merchantId, tid, product),
    {
      invalidate: [
        ['terminals', merchantId],
        ['products', merchantId],
      ],
      success: t('retrySent'),
    },
  );
}

/** Connect / disable a product on several terminals with one signature. */
export function useProductChange(offerItem?: string) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const productName = useProductName();

  return useSignedMutation({
    items: (request: ChangeRequest) => [
      ...(offerItem ? [offerItem] : []),
      t('review.signItem', {
        action: t(`review.signAction.${request.action}`),
        product: productName(request.product),
        tids: request.tids.join(', '),
      }),
    ],
    run: (request, signature) => terminalsApi.applyChange(merchantId, { ...request, signature }),
    success: ({ applied }, request) =>
      request.action === 'connect'
        ? t('review.connected', { count: applied })
        : t('review.disabled', { product: productName(request.product), count: applied }),
  });
}

export function useConditionChange(tid: string, termLabel: (term: number) => string) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();

  return useSignedMutation({
    items: (change: ConditionOp) => [
      change.op === 'swap'
        ? t('conditions.signSwap', { term: termLabel(change.term), newTerm: termLabel(change.newTerm), tid })
        : t(change.op === 'add' ? 'conditions.signAdd' : 'conditions.signRemove', {
            term: termLabel(change.term),
            tid,
          }),
    ],
    run: (change, signature) => terminalsApi.changeCondition(merchantId, tid, { ...change, signature }),
    success: (_, change) => t(change.op === 'remove' ? 'conditions.removed' : 'conditions.applied', { tid }),
  });
}
