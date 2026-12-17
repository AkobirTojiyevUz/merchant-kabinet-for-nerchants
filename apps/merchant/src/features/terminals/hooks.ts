import { useQuery, useQueryClient } from '@tanstack/react-query';
import { feedback, useAction } from '@uzcard/ui';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { SignedAction, SigningAction } from '@/shared/eds/api';
import { useSignedAction } from '@/shared/eds/useSignedAction';
import { sessionKeys, useMerchantId, useSession } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { terminalQueries, terminalsApi } from './api';
import { useProductName } from './labels';
import type { ChangeRequest, ConditionOp, NewTerminalsConnect } from './types';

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

/** Signed terminal action: success toast and fresh terminal state afterwards. */
function useSignedTerminalAction<TVars, TResult>(options: {
  signing: (vars: TVars) => SigningAction;
  items: (vars: TVars) => string[];
  run: (vars: TVars, signed: SignedAction) => Promise<TResult>;
  success: (result: TResult, vars: TVars) => string;
}) {
  const refresh = useRefreshTerminals();
  return useSignedAction({
    ...options,
    onSuccess: async (result: TResult, vars: TVars) => {
      feedback.success(options.success(result, vars));
      await refresh();
    },
  });
}

/** Connect / disable a product on several terminals with one signature. */
export function useProductChange(offerItem?: string) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const productName = useProductName();

  return useSignedTerminalAction({
    signing: (request: ChangeRequest) => ({ action: 'productChange', params: request }),
    items: (request) => [
      ...(offerItem ? [offerItem] : []),
      t('review.signItem', {
        action: t(`review.signAction.${request.action}`),
        product: productName(request.product),
        tids: request.tids.join(', '),
      }),
    ],
    run: (request, signed) => terminalsApi.applyChange(merchantId, request, signed),
    success: ({ applied }, request) =>
      request.action === 'connect'
        ? t('review.connected', { count: applied })
        : t('review.disabled', { product: productName(request.product), count: applied }),
  });
}

/** Add, remove or swap a term of a conditional product (Islamic installment) on one terminal. */
export function useConditionChange(
  tid: string,
  termLabel: (term: number) => string,
  product: ProductCode = 'islamic',
) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();

  return useSignedTerminalAction({
    signing: (change: ConditionOp) => ({ action: 'conditionChange', params: { tid, product, ...change } }),
    items: (change) => [
      change.op === 'swap'
        ? t('conditions.signSwap', { term: termLabel(change.term), newTerm: termLabel(change.newTerm), tid })
        : t(change.op === 'add' ? 'conditions.signAdd' : 'conditions.signRemove', {
            term: termLabel(change.term),
            tid,
          }),
    ],
    run: (change, signed) => terminalsApi.changeCondition(merchantId, tid, product, change, signed),
    success: (_, change) => t(change.op === 'remove' ? 'conditions.removed' : 'conditions.applied', { tid }),
  });
}

/** Take freshly found terminals into the cabinet, bind them and switch products on. */
export function useConnectNewTerminals() {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const productName = useProductName();

  return useSignedTerminalAction({
    signing: (request: NewTerminalsConnect) => ({ action: 'terminalsConnect', params: request }),
    items: (request) => [
      t('fresh.signItem', {
        tids: request.tids.join(', '),
        products: request.products.map(productName).join(', '),
      }),
    ],
    run: (request, signed) => terminalsApi.connectNew(merchantId, request, signed),
    success: ({ connected }) => t('fresh.done', { count: connected }),
  });
}
