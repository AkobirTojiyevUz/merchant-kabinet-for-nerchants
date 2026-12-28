import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/shared/session/useSession';
import { notificationQueries } from './api';

/**
 * Notifications that need an action: the menu badge, the bell and the tab of the page all show this
 * number, from the same answer as the list itself. `counters.notifications` of the context is counted
 * apart from the list and differs from it. Undefined until the first answer.
 */
export function useActionableCount() {
  const { merchantId, access } = useSession();
  const { data } = useQuery({
    ...notificationQueries.list(merchantId ?? '', 'actionable'),
    // branch staff have no notifications section
    enabled: !!merchantId && !access.scoped,
    refetchInterval: 60_000,
  });
  return data?.counts.actionable;
}
