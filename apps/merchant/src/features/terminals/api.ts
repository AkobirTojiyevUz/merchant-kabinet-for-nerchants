import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath, numericId } from '@/shared/api';
import { signedRequest, type SignedAction } from '@/shared/eds/api';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import type {
  ChangePreview,
  ChangeRequest,
  ConditionOp,
  NewTerminals,
  NewTerminalsConnect,
  TerminalDetails,
  TerminalList,
  TerminalRow,
} from './types';

const path = merchantPath;

export const terminalsApi = {
  list: (merchantId: string) => unwrap(http.get<TerminalList>(path(merchantId, '/terminals'))),
  get: (merchantId: string, tid: string) =>
    unwrap(http.get<TerminalDetails>(path(merchantId, `/terminals/${tid}`))),
  sync: (merchantId: string) => unwrap(http.post<{ found: number }>(path(merchantId, '/terminals/sync'))),
  /** Only a connection in `error`; the server re-sends it to integration-hub. */
  retry: (merchantId: string, tid: string, product: ProductCode) =>
    unwrap(http.post<void>(path(merchantId, `/terminals/${tid}/retry`), { product })),
  rename: (merchantId: string, tid: string, name: string) =>
    unwrap(http.put<void>(path(merchantId, `/terminals/${tid}/name`), { name })),
  bindBranch: (merchantId: string, tid: string, branchId: string) =>
    unwrap(http.put<void>(path(merchantId, `/terminals/${tid}/branch`), { branchId: numericId(branchId) })),
  preview: (merchantId: string, request: ChangeRequest) =>
    unwrap(http.post<ChangePreview>(path(merchantId, '/product-changes/preview'), request)),
  applyChange: (merchantId: string, request: ChangeRequest, signed: SignedAction) =>
    unwrap(
      http.post<{ applied: number }>(
        path(merchantId, '/product-changes'),
        { ...request, ...signed },
        signedRequest(signed),
      ),
    ),
  changeCondition: (
    merchantId: string,
    tid: string,
    product: ProductCode,
    change: ConditionOp,
    signed: SignedAction,
  ) =>
    unwrap(
      http.post<void>(
        path(merchantId, `/terminals/${tid}/${product}-conditions`),
        { ...change, ...signed },
        signedRequest(signed),
      ),
    ),
  newTerminals: (merchantId: string) => unwrap(http.get<NewTerminals>(path(merchantId, '/terminals/new'))),
  connectNew: (merchantId: string, request: NewTerminalsConnect, signed: SignedAction) =>
    unwrap(
      http.post<{ connected: number }>(
        path(merchantId, '/terminals/new/connect'),
        { ...request, ...signed },
        signedRequest(signed),
      ),
    ),
};

export const terminalKeys = {
  all: (merchantId: string) => ['terminals', merchantId] as const,
  detail: (merchantId: string, tid: string) => ['terminals', merchantId, 'detail', tid] as const,
  fresh: (merchantId: string) => ['terminals', merchantId, 'new'] as const,
};

const hasPending = (rows: TerminalRow[]) =>
  rows.some((t) => PRODUCTS.some((p) => t.products[p]?.status === 'pending'));

/** Polls while processing has not answered for some terminal. */
const PENDING_POLL_MS = 2_500;

export const terminalQueries = {
  list: (merchantId: string) =>
    queryOptions({
      queryKey: terminalKeys.all(merchantId),
      queryFn: () => terminalsApi.list(merchantId),
      refetchInterval: (query) => (hasPending(query.state.data?.items ?? []) ? PENDING_POLL_MS : false),
    }),
  detail: (merchantId: string, tid: string) =>
    queryOptions({
      queryKey: terminalKeys.detail(merchantId, tid),
      queryFn: () => terminalsApi.get(merchantId, tid),
      refetchInterval: (query) =>
        query.state.data && hasPending([query.state.data.terminal]) ? PENDING_POLL_MS : false,
    }),
  fresh: (merchantId: string) =>
    queryOptions({
      queryKey: terminalKeys.fresh(merchantId),
      queryFn: () => terminalsApi.newTerminals(merchantId),
    }),
};
