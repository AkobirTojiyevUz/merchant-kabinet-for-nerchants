import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { MerchantNotification, NotificationType } from '@/shared/types/entities';

export type NotificationFilter = 'all' | 'actionable' | 'unread';
export const NOTIFICATION_FILTERS: readonly NotificationFilter[] = ['all', 'actionable', 'unread'];

export interface NotificationList {
  items: MerchantNotification[];
  counts: Record<NotificationFilter, number>;
}

/** Names Dev uses for the contract's types. */
const TYPE_ALIASES: Record<string, NotificationType> = {
  terminal_live: 'terminal_active',
  branch_photo_rejected: 'photo_rejected',
};

/** Links come as `/terminals/62411` or `/documents`; the cabinet routes live under `/cabinet`. */
function cabinetLink(link: string | null) {
  if (!link) return null;
  const terminal = /^\/terminals\/([^/?#]+)$/.exec(link);
  if (terminal) return `/cabinet/terminals?tid=${terminal[1]}`;
  return link.startsWith('/cabinet') ? link : `/cabinet${link}`;
}

const normalize = (n: MerchantNotification): MerchantNotification => ({
  ...n,
  type: TYPE_ALIASES[n.type] ?? n.type,
  link: cabinetLink(n.link),
});

export const notificationsApi = {
  list: (merchantId: string, filter: NotificationFilter) =>
    unwrap(
      http.get<NotificationList>(merchantPath(merchantId, '/notifications'), { params: { filter } }),
    ).then((list) => ({ ...list, items: list.items.map(normalize) })),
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
