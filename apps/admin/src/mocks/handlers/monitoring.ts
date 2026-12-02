import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import { db, openApproval, writeAudit } from '../db';
import { fail, secured } from '../http';

type IdParams = { id: string };

const findMismatch = (id: string) => db.reconciliation.find((r) => r.id === id);

export const monitoringHandlers = [
  secured.get('/monitoring/summary', 'monitoring.view', () =>
    HttpResponse.json({
      errors: db.terminalErrors.length,
      mismatches: db.reconciliation.length,
      unfinishedRegistrations: db.pipeline.filter(
        (p) => !p.merchantId && dayjs(p.startedAt).isAfter(dayjs().subtract(60, 'day')),
      ).length,
    }),
  ),

  secured.get('/terminal-errors', 'monitoring.view', () =>
    HttpResponse.json([...db.terminalErrors].sort((a, b) => b.since.localeCompare(a.since))),
  ),

  secured.put<{ tid: string }>(
    '/terminal-errors/:tid/comment',
    'terminals.retry',
    async ({ params, request }) => {
      const error = db.terminalErrors.find((e) => e.tid === params.tid);
      if (!error) return fail(404, 'not_found', 'Terminal error not found');
      const { comment } = (await request.json()) as { comment: string };
      error.comment = comment.trim() || null;
      return HttpResponse.json(error);
    },
  ),

  secured.get('/whitelist', 'monitoring.view', () => HttpResponse.json(db.whitelist)),

  secured.put('/whitelist', 'whitelist.manage', async ({ request, user: { actor } }) => {
    const { enabled } = (await request.json()) as { enabled: boolean };
    if (db.whitelist.enabled !== enabled) {
      db.whitelist.enabled = enabled;
      db.whitelist.currentRate = enabled ? 12 : 0;
      writeAudit(actor, enabled ? 'whitelist_resumed' : 'whitelist_paused', 'Whitelist');
    }
    return HttpResponse.json(db.whitelist);
  }),

  secured.get('/reconciliation', 'monitoring.view', () => HttpResponse.json(db.reconciliation)),

  secured.post<IdParams>('/reconciliation/:id/retry', 'terminals.retry', ({ params, user: { actor } }) => {
    const mismatch = findMismatch(params.id);
    if (!mismatch) return fail(404, 'not_found', 'Mismatch not found');
    if (!db.whitelist.enabled) return fail(409, 'whitelist_paused', 'Whitelist connections are paused');
    db.reconciliation = db.reconciliation.filter((r) => r.id !== params.id);
    writeAudit(actor, 'terminal_retry', `TID ${mismatch.tid}`);
    return new HttpResponse(null, { status: 204 });
  }),

  secured.post<IdParams>(
    '/reconciliation/:id/remove',
    'whitelist.manage',
    async ({ params, request, user: { actor } }) => {
      const mismatch = findMismatch(params.id);
      if (!mismatch) return fail(404, 'not_found', 'Mismatch not found');
      if (
        db.approvals.some(
          (a) => a.payload.kind === 'whitelist_remove' && a.payload.mismatchId === mismatch.id,
        )
      ) {
        return fail(409, 'approval_pending', 'Removal is already awaiting approval');
      }
      const { reason } = (await request.json()) as { reason: string };
      return HttpResponse.json(
        openApproval(actor, {
          kind: 'whitelist_remove',
          target: `TID ${mismatch.tid}`,
          reason,
          payload: { kind: 'whitelist_remove', mismatchId: mismatch.id },
        }),
        { status: 202 },
      );
    },
  ),
];
