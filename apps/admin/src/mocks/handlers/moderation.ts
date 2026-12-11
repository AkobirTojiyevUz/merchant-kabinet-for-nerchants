import { HttpResponse } from 'msw';
import {
  PHOTO_REJECT_REASONS,
  REJECT_REASONS,
  type PhotoRejectReason,
  type RejectReason,
} from '@/features/moderation/types';
import { db, findMerchant, writeAudit } from '../db';
import { fail, secured } from '../http';
import { categoryLabel } from './merchants';

type IdParams = { id: string };

function take(id: string) {
  const card = db.moderation.find((c) => c.id === id);
  if (card) db.moderation = db.moderation.filter((c) => c.id !== id);
  return card;
}

function takePhotos(id: string) {
  const review = db.photoReviews.find((r) => r.id === id);
  if (review) db.photoReviews = db.photoReviews.filter((r) => r.id !== id);
  return review;
}

export const moderationHandlers = [
  secured.get('/moderation/queue', 'moderation.manage', () =>
    HttpResponse.json(db.moderation.map((card) => ({ ...card, categoryName: categoryLabel(card.category) }))),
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

  secured.get('/moderation/photos', 'moderation.manage', () => HttpResponse.json(db.photoReviews)),

  secured.post<IdParams>(
    '/moderation/photos/:id/approve',
    'moderation.manage',
    ({ params, user: { actor } }) => {
      const review = takePhotos(params.id);
      if (!review) return fail(404, 'not_found', 'Photos not found');
      const branch = findMerchant(review.merchantId)?.branchList.find((b) => b.name === review.branchName);
      if (branch) branch.photosApproved = true;
      writeAudit(actor, 'photos_approved', `${review.branchName} · ${review.photos}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),

  secured.post<IdParams>(
    '/moderation/photos/:id/reject',
    'moderation.manage',
    async ({ params, request, user: { actor } }) => {
      const { reason } = (await request.json()) as { reason: PhotoRejectReason };
      if (!PHOTO_REJECT_REASONS.includes(reason))
        return fail(422, 'invalid_reason', 'Unknown rejection reason');
      const review = takePhotos(params.id);
      if (!review) return fail(404, 'not_found', 'Photos not found');
      const branch = findMerchant(review.merchantId)?.branchList.find((b) => b.name === review.branchName);
      if (branch) branch.photos = 0;
      writeAudit(actor, 'photos_rejected', `${review.branchName} · ${reason}`);
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
