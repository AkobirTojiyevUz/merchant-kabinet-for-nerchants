import { HttpResponse } from 'msw';
import { applyApproval, closeApproval, db, strip, writeAudit } from '../db';
import { fail, secured } from '../http';

type IdParams = { id: string };

export const approvalHandlers = [
  secured.get('/approvals', 'approvals.decide', () => HttpResponse.json(db.approvals.map(strip))),

  ...(['approve', 'reject'] as const).map((decision) =>
    secured.post<IdParams>(
      `/approvals/:id/${decision}`,
      'approvals.decide',
      ({ params, user: { actor } }) => {
        const approval = db.approvals.find((a) => a.id === params.id);
        if (!approval) return fail(404, 'not_found', 'Approval not found');
        if (approval.createdBy.id === actor.id) {
          return fail(403, 'own_action', 'The author cannot decide on their own action');
        }

        if (decision === 'approve') applyApproval(approval);
        closeApproval(approval.id);
        writeAudit(
          actor,
          decision === 'approve' ? 'approval_confirmed' : 'approval_rejected',
          approval.target,
        );
        return new HttpResponse(null, { status: 204 });
      },
    ),
  ),
];
