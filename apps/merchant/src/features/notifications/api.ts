import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { MerchantNotification } from '@/shared/types/entities';

export type NotificationFilter = 'all' | 'actionable' | 'unread';
export const NOTIFICATION_FILTERS: readonly NotificationFilter[] = ['all', 'actionable', 'unread'];

export interface NotificationList {
  items: MerchantNotification[];
  counts: Record<NotificationFilter, number>;
}

export const notificationsApi = {
  /** `link` is a ready cabinet route (`/cabinet/terminals?tid=…`), or null when there is nowhere to go. */
  list: (merchantId: string, filter: NotificationFilter) =>
    unwrap(
      http.get<NotificationList>(merchantPath(merchantId, '/notifications'), { params: { filter } }),
    ).then((list) => {
      if (filter !== 'actionable') return list;
      // the tab promises only what still needs an action, whatever else the answer carries
      const items = list.items.filter((n) => n.actionable);
      const actionable = list.counts.actionable - (list.items.length - items.length);
      return { items, counts: { ...list.counts, actionable } };
    }),
  markRead: (merchantId: string, id: string) =>
    unwrap(http.post<void>(merchantPath(merchantId, `/notifications/${id}/read`))),
  markAllRead: (merchantId: string) =>
    unwrap(http.post<void>(merchantPath(merchantId, '/notifications/read-all'))),
};

export const notificationKeys = {
  all: (merchantId: string) => ['notifications', merchantId] as const,
};

export const notificationQueries = {
  list: (merchantId: string, filter: NotificationFilter) =>
    queryOptions({
      queryKey: [...notificationKeys.all(merchantId), filter],
      queryFn: () => notificationsApi.list(merchantId, filter),
    }),
};
