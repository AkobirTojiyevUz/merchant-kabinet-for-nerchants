import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { ProductCode } from '@/shared/types/domain';
import type {
  ChangePreview,
  ChangeRequest,
  ConditionOp,
  NewTerminals,
  NewTerminalsConnect,
  TerminalDetails,
  TerminalList,
} from './types';

const path = (merchantId: string, rest: string) => merchantPath(merchantId, rest);

type Signed<T> = T & { signature: string };

export const terminalsApi = {
  list: (merchantId: string) => unwrap(http.get<TerminalList>(path(merchantId, '/terminals'))),
  get: (merchantId: string, tid: string) =>
    unwrap(http.get<TerminalDetails>(path(merchantId, `/terminals/${tid}`))),
  sync: (merchantId: string) => unwrap(http.post<{ found: number }>(path(merchantId, '/terminals/sync'))),
  retry: (merchantId: string, tid: string, product: ProductCode) =>
    unwrap(http.post<void>(path(merchantId, `/terminals/${tid}/retry`), { product })),
  rename: (merchantId: string, tid: string, name: string) =>
    unwrap(http.put<void>(path(merchantId, `/terminals/${tid}/name`), { name })),
  bindBranch: (merchantId: string, tid: string, branchId: string) =>
    unwrap(http.put<void>(path(merchantId, `/terminals/${tid}/branch`), { branchId })),
  preview: (merchantId: string, request: ChangeRequest) =>
    unwrap(http.post<ChangePreview>(path(merchantId, '/product-changes/preview'), request)),
  applyChange: (merchantId: string, request: Signed<ChangeRequest>) =>
    unwrap(http.post<{ applied: number }>(path(merchantId, '/product-changes'), request)),
  changeCondition: (merchantId: string, tid: string, change: Signed<ConditionOp>) =>
    unwrap(http.post<void>(path(merchantId, `/terminals/${tid}/islamic-conditions`), change)),
  newTerminals: (merchantId: string) => unwrap(http.get<NewTerminals>(path(merchantId, '/terminals/new'))),
  connectNew: (merchantId: string, request: Signed<NewTerminalsConnect>) =>
    unwrap(http.post<{ connected: number }>(path(merchantId, '/terminals/new/connect'), request)),
};

export const terminalKeys = {
  all: (merchantId: string) => ['terminals', merchantId] as const,
  detail: (merchantId: string, tid: string) => ['terminals', merchantId, 'detail', tid] as const,
  fresh: (merchantId: string) => ['terminals', merchantId, 'new'] as const,
};

const hasPending = (list: TerminalList | undefined) =>
  !!list?.items.some((t) => [t.products.uzcard, t.products.islamic].some((p) => p?.status === 'pending'));

/** Polls while processing has not answered for some terminal. */
const PENDING_POLL_MS = 2_500;

export const terminalQueries = {
  list: (merchantId: string) =>
    queryOptions({
      queryKey: terminalKeys.all(merchantId),
      queryFn: () => terminalsApi.list(merchantId),
      refetchInterval: (query) => (hasPending(query.state.data) ? PENDING_POLL_MS : false),
    }),
  detail: (merchantId: string, tid: string) =>
    queryOptions({
      queryKey: terminalKeys.detail(merchantId, tid),
      queryFn: () => terminalsApi.get(merchantId, tid),
      refetchInterval: (query) =>
        query.state.data && hasPending({ items: [query.state.data.terminal], branches: [] })
          ? PENDING_POLL_MS
          : false,
    }),
  fresh: (merchantId: string) =>
    queryOptions({
      queryKey: terminalKeys.fresh(merchantId),
      queryFn: () => terminalsApi.newTerminals(merchantId),
    }),
};
