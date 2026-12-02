import { queryOptions } from '@tanstack/react-query';
import type { LocalizedText } from '@/features/dictionaries/types';
import type { ModerationCard, RejectReason } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

/** Queue entry as served by the API: the category is resolved server-side. */
export type ModerationItem = ModerationCard & { category: LocalizedText };

export const moderationApi = {
  queue: () => unwrap(http.get<ModerationItem[]>('/moderation/queue')),
  approve: (id: string) => unwrap(http.post<void>(`/moderation/${id}/approve`)),
  reject: ({ id, reason }: { id: string; reason: RejectReason }) =>
    unwrap(http.post<void>(`/moderation/${id}/reject`, { reason })),
};

export const moderationKeys = {
  all: ['moderation'] as const,
  queue: () => [...moderationKeys.all, 'queue'] as const,
};

export const moderationQueries = {
  queue: () => queryOptions({ queryKey: moderationKeys.queue(), queryFn: moderationApi.queue }),
};
