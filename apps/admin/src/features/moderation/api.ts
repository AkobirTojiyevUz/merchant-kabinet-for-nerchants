import { queryOptions } from '@tanstack/react-query';
import type { CategoryLabel } from '@/features/merchants/types';
import type { BranchPhotoReview, ModerationCard, PhotoRejectReason, RejectReason } from './types';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

/** Queue entry as served by the API: category and subcategory names are resolved server-side. */
export type ModerationItem = ModerationCard & { categoryName: CategoryLabel | null };

export const moderationApi = {
  queue: () => unwrap(http.get<ModerationItem[]>('/moderation/queue')),
  approve: (id: string) => unwrap(http.post<void>(`/moderation/${id}/approve`)),
  reject: ({ id, reason }: { id: string; reason: RejectReason }) =>
    unwrap(http.post<void>(`/moderation/${id}/reject`, { reason })),
  photos: () => unwrap(http.get<BranchPhotoReview[]>('/moderation/photos')),
  approvePhotos: (id: string) => unwrap(http.post<void>(`/moderation/photos/${id}/approve`)),
  rejectPhotos: ({ id, reason }: { id: string; reason: PhotoRejectReason }) =>
    unwrap(http.post<void>(`/moderation/photos/${id}/reject`, { reason })),
};

export const moderationKeys = {
  all: ['moderation'] as const,
  queue: () => [...moderationKeys.all, 'queue'] as const,
  photos: () => [...moderationKeys.all, 'photos'] as const,
};

export const moderationQueries = {
  queue: () => queryOptions({ queryKey: moderationKeys.queue(), queryFn: moderationApi.queue }),
  photos: () => queryOptions({ queryKey: moderationKeys.photos(), queryFn: moderationApi.photos }),
};
