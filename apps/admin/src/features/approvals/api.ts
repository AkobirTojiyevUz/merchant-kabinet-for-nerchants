import { queryOptions } from '@tanstack/react-query';
import type { Approval } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export type Decision = 'approve' | 'reject';

export const approvalsApi = {
  list: () => unwrap(http.get<Approval[]>('/approvals')),
  decide: ({ id, decision }: { id: string; decision: Decision }) =>
    unwrap(http.post<void>(`/approvals/${id}/${decision}`)),
};

export const approvalKeys = {
  all: ['approvals'] as const,
  list: () => [...approvalKeys.all, 'list'] as const,
};

export const approvalQueries = {
  list: () => queryOptions({ queryKey: approvalKeys.list(), queryFn: approvalsApi.list }),
};
