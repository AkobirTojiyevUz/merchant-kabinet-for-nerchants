import { fail, nextId, now, say } from '@uzcard/mock-kit';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { OfferRecord } from '@/shared/types/entities';
import { db, merchantRoute, secured, signatureState, signer } from '../core/db';

/** A one-page PDF with a title line — enough for downloads to open in a viewer. */
export function pdfResponse(title: string) {
  const text = title.replace(/[()\\]/g, '').replace(/[^\x20-\x7E]/g, '?');
  const stream = `BT /F1 18 Tf 72 760 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((obj, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new HttpResponse(body, { headers: { 'Content-Type': 'application/pdf' } });
}

const DOCUMENT_NAMES: Record<OfferRecord['document'], { ru: string; uz: string }> = {
  platform: { ru: 'Оферта платформы', uz: 'Platforma ofertasi' },
  uzcard: { ru: 'Оферта «UzCard BNPL»', uz: '«UzCard BNPL» ofertasi' },
  islamic: { ru: 'Оферта «Исламская рассрочка»', uz: '«Islomiy muddatli to‘lov» ofertasi' },
};

const stripPdf = (file: string) => file.replace(/\.pdf$/i, '');

function offerView(merchantId: string, offer: (typeof db.offers)[number]): OfferRecord {
  const signature = signatureState(merchantId, offer.id);
  // a product that isn't connected has nothing to re-sign: it will be signed in its current version on connection
  return signature.state === 'notConnected'
    ? { ...offer, ...signature, signDeadline: null }
    : { ...offer, ...signature };
}

/** Of a product the merchant hasn't connected yet only the newest version is listed. */
function merchantOffers(merchantId: string) {
  const views = db.offers.map((o) => offerView(merchantId, o));
  return views.filter(
    (view) =>
      view.state !== 'notConnected' ||
      !views.some((other) => other.document === view.document && other.version > view.version),
  );
}

const docNumber = () =>
  `MP-${dayjs().format('DDMM')}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`;

export const documentsHandlers = [
  merchantRoute('get', '/offers', { permission: 'export' }, ({ merchant }) =>
    HttpResponse.json(merchantOffers(merchant.id)),
  ),

  merchantRoute<{ id: string }>('get', '/offers/:id', { permission: 'export' }, ({ params, merchant }) => {
    const offer = db.offers.find((o) => o.id === params.id);
    return offer
      ? HttpResponse.json(offerView(merchant.id, offer))
      : fail(404, 'not_found', 'Offer not found');
  }),

  merchantRoute<{ id: string }>(
    'post',
    '/offers/:id/sign',
    { ownerOnly: true },
    async ({ request, params, merchant, user }) => {
      const offer = db.offers.find((o) => o.id === params.id);
      if (!offer) return fail(404, 'not_found', 'Offer not found');
      const { signature } = (await request.json()) as { signature?: string };
      if (!signature) return fail(422, 'signature_required', 'Signature required');
      const { state } = signatureState(merchant.id, offer.id);
      if (state === 'signed') {
        return fail(
          409,
          'already_signed',
          say(request, {
            ru: `Оферта ${offer.version} уже подписана`,
            uz: `${offer.version} ofertasi allaqachon imzolangan`,
          }),
        );
      }
      db.signatures.push({
        merchantId: merchant.id,
        offerId: offer.id,
        signedAt: now(),
        docNumber: docNumber(),
      });
      db.signLog.unshift({
        id: nextId('sig'),
        merchantId: merchant.id,
        at: now(),
        items: [`${say(request, DOCUMENT_NAMES[offer.document])} v${offer.version}`],
        signer: signer(user),
      });
      return HttpResponse.json(offerView(merchant.id, offer));
    },
  ),

  merchantRoute('get', '/sign-log', { permission: 'export' }, ({ merchant }) =>
    HttpResponse.json(db.signLog.filter((e) => e.merchantId === merchant.id)),
  ),

  merchantRoute<{ file: string }>('get', '/sign-log/:file', { permission: 'export' }, ({ params }) =>
    pdfResponse(`Sign confirmation ${stripPdf(params.file)}`),
  ),

  secured.get<{ file: string }>('/offers/:file', null, ({ params }) =>
    pdfResponse(`Offer ${stripPdf(params.file)}`),
  ),

  secured.get<{ file: string }>('/documents/:file', null, ({ params }) =>
    pdfResponse(`Document ${stripPdf(params.file)}`),
  ),
];
