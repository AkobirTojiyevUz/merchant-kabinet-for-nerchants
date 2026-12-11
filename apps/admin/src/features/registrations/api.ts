import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { UnfinishedRegistration } from './types';

export const registrationsApi = {
  list: () => unwrap(http.get<UnfinishedRegistration[]>('/registrations')),
  remind: (id: string) => unwrap(http.post<void>(`/registrations/${id}/remind`)),
  notifyAgent: (id: string) => unwrap(http.post<void>(`/registrations/${id}/notify-agent`)),
};

export const registrationKeys = {
  all: ['registrations'] as const,
};

export const registrationQueries = {
  list: () => queryOptions({ queryKey: registrationKeys.all, queryFn: registrationsApi.list }),
};
