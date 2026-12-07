import { findSubcategory } from '@uzcard/ui';
import { HttpResponse } from 'msw';
import { REJECT_REASONS, type RejectReason } from '@/features/moderation/types';
import { db, writeAudit } from '../db';
import { fail, secured } from '../http';

type IdParams = { id: string };

const UNKNOWN_CATEGORY = { ru: '—', uz: '—' };
const categoryName = (key: string) =>
  findSubcategory(db.categories, key)?.subcategory.name ?? UNKNOWN_CATEGORY;

function take(id: string) {
  const card = db.moderation.find((c) => c.id === id);
  if (card) db.moderation = db.moderation.filter((c) => c.id !== id);
  return card;
}

export const moderationHandlers = [
  secured.get('/moderation/queue', 'moderation.manage', () =>
    HttpResponse.json(db.moderation.map((card) => ({ ...card, categoryName: categoryName(card.category) }))),
  ),

  secured.post<IdParams>('/moderation/:id/approve', 'moderation.manage', ({ params, user: { actor } }) => {
    const card = take(params.id);
    if (!card) return fail(404, 'not_found', 'Card not found');
    writeAudit(actor, 'card_approved', card.tradeName);
    return new HttpResponse(null, { status: 204 });
  }),

  secured.post<IdParams>(
    '/moderation/:id/reject',
    'moderation.manage',
    async ({ params, request, user: { actor } }) => {
      const { reason } = (await request.json()) as { reason: RejectReason };
      if (!REJECT_REASONS.includes(reason)) return fail(422, 'invalid_reason', 'Unknown rejection reason');
      const card = take(params.id);
      if (!card) return fail(404, 'not_found', 'Card not found');
      writeAudit(actor, 'card_rejected', `${card.tradeName} · ${reason}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
