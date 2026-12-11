import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { Ticket, TicketMessage, TicketSummary } from './types';

export const supportApi = {
  list: () => unwrap(http.get<TicketSummary[]>('/support/tickets')),
  get: (id: string) => unwrap(http.get<Ticket>(`/support/tickets/${id}`)),
  reply: ({ id, text }: { id: string; text: string }) =>
    unwrap(http.post<TicketMessage>(`/support/tickets/${id}/messages`, { text })),
  close: (id: string) => unwrap(http.post<void>(`/support/tickets/${id}/close`)),
};

export const supportKeys = {
  all: ['support'] as const,
  list: () => [...supportKeys.all, 'list'] as const,
  ticket: (id: string) => [...supportKeys.all, 'ticket', id] as const,
};

export const supportQueries = {
  list: () =>
    queryOptions({ queryKey: supportKeys.list(), queryFn: supportApi.list, refetchInterval: 30_000 }),
  ticket: (id: string) =>
    queryOptions({ queryKey: supportKeys.ticket(id), queryFn: () => supportApi.get(id) }),
};
