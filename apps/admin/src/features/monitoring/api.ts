import { queryOptions } from '@tanstack/react-query';
import type { Approval } from '@/features/approvals/types';
import type { MonitoringSummary, ReconMismatch, TerminalError, WhitelistState } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export const monitoringApi = {
  summary: () => unwrap(http.get<MonitoringSummary>('/monitoring/summary')),
  errors: () => unwrap(http.get<TerminalError[]>('/terminal-errors')),
  comment: (tid: string, comment: string) =>
    unwrap(http.put<TerminalError>(`/terminal-errors/${tid}/comment`, { comment })),
  whitelist: () => unwrap(http.get<WhitelistState>('/whitelist')),
  setWhitelist: (enabled: boolean) => unwrap(http.put<WhitelistState>('/whitelist', { enabled })),
  reconciliation: () => unwrap(http.get<ReconMismatch[]>('/reconciliation')),
  retryMismatch: (id: string) => unwrap(http.post<void>(`/reconciliation/${id}/retry`)),
  removeMismatch: (id: string, reason: string) =>
    unwrap(http.post<Approval>(`/reconciliation/${id}/remove`, { reason })),
};

export const monitoringKeys = {
  all: ['monitoring'] as const,
  summary: () => [...monitoringKeys.all, 'summary'] as const,
  errors: () => [...monitoringKeys.all, 'errors'] as const,
  whitelist: () => [...monitoringKeys.all, 'whitelist'] as const,
  reconciliation: () => [...monitoringKeys.all, 'reconciliation'] as const,
};

export const monitoringQueries = {
  summary: () => queryOptions({ queryKey: monitoringKeys.summary(), queryFn: monitoringApi.summary }),
  errors: () => queryOptions({ queryKey: monitoringKeys.errors(), queryFn: monitoringApi.errors }),
  whitelist: () =>
    queryOptions({
      queryKey: monitoringKeys.whitelist(),
      queryFn: monitoringApi.whitelist,
      refetchInterval: 30_000,
    }),
  reconciliation: () =>
    queryOptions({ queryKey: monitoringKeys.reconciliation(), queryFn: monitoringApi.reconciliation }),
};
