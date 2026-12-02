import { fail, noContent } from '@uzcard/mock-kit';
import { HttpResponse } from 'msw';
import type { MerchantNotification } from '@/shared/types/entities';
import { db, merchantRoute, pendingOffer, persist, terminalsOf, terminalView } from '../core/db';

type StoredNotification = (typeof db.notifications)[number];

/** Whether the problem behind an actionable notification still exists. */
function stillRelevant(n: StoredNotification) {
  switch (n.type) {
    case 'terminal_error': {
      const terminal = terminalsOf(n.merchantId).find((t) => t.tid === n.params.tid);
      return !!terminal && terminalView(terminal).products.uzcard?.status === 'error';
    }
    case 'offer_new_version':
      return !!pendingOffer(n.merchantId);
    case 'new_terminals':
      return db.newTerminals.some((t) => t.merchantId === n.merchantId);
    default:
      return n.actionable;
  }
}

function view(n: StoredNotification): MerchantNotification {
  const { merchantId, ...rest } = n;
  const offer = n.type === 'offer_new_version' ? pendingOffer(merchantId) : null;
  return {
    ...rest,
    params: offer ? { ...n.params, state: offer.state, deadline: offer.deadline } : n.params,
  };
}

const notificationsOf = (merchantId: string) => db.notifications.filter((n) => n.merchantId === merchantId);

export const notificationsHandlers = [
  merchantRoute('get', '/notifications', null, ({ request, merchant, access }) => {
    if (access.scoped) return fail(403, 'forbidden', 'Forbidden');
    let changed = false;
    for (const n of notificationsOf(merchant.id)) {
      if (n.actionable && !stillRelevant(n)) {
        n.actionable = false;
        changed = true;
      }
    }
    if (changed) persist();

    const filter = new URL(request.url).searchParams.get('filter');
    const items = notificationsOf(merchant.id)
      .filter((n) => (filter === 'actionable' ? n.actionable : filter === 'unread' ? !n.read : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(view);
    const all = notificationsOf(merchant.id);
    return HttpResponse.json({
      items,
      counts: {
        all: all.length,
        actionable: all.filter((n) => n.actionable).length,
        unread: all.filter((n) => !n.read).length,
      },
    });
  }),

  merchantRoute<{ nid: string }>('post', '/notifications/:nid/read', null, ({ params, merchant }) => {
    const n = notificationsOf(merchant.id).find((x) => x.id === params.nid);
    if (!n) return fail(404, 'not_found', 'Notification not found');
    n.read = true;
    return noContent();
  }),

  merchantRoute('post', '/notifications/read-all', null, ({ merchant }) => {
    notificationsOf(merchant.id).forEach((n) => (n.read = true));
    return noContent();
  }),
];
