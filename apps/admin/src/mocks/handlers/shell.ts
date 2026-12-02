import { HttpResponse } from 'msw';
import { db } from '../db';
import { fail, secured } from '../http';

/** Endpoints used by the layout itself: global search and menu counters. */
export const shellHandlers = [
  secured.get('/navigation/counters', null, ({ user }) =>
    HttpResponse.json({
      monitoring: db.terminalErrors.length,
      approvals: db.approvals.filter((a) => a.createdBy.id !== user.id).length,
      moderation: db.moderation.length,
    }),
  ),

  secured.get('/search', 'merchants.view', ({ request }) => {
    const q = (new URL(request.url).searchParams.get('q') ?? '').replace(/[\s+-]/g, '');
    if (q.length < 3) return fail(404, 'not_found', 'Nothing found');

    const merchant = db.merchants.find(
      (m) =>
        m.inn.includes(q) || m.phone.includes(q) || m.terminalList.some((t) => t.tid === q || t.mid === q),
    );
    return merchant
      ? HttpResponse.json({ type: 'merchant', id: merchant.id })
      : fail(404, 'not_found', 'Nothing found');
  }),
];
