import { HttpResponse } from 'msw';
import type { ProductAggregate, ProductInfo, ProductSummary } from '@/features/products/types';
import type { ProductCode } from '@/shared/types/domain';
import { db, merchantRoute, secured, terminalsOf, terminalView } from '../core/db';

export const CATALOG: ProductInfo[] = [
  {
    code: 'uzcard',
    ratePercent: 6,
    terms: [3, 6, 12],
    posTerms: [3],
    qrTerms: [3, 6, 12],
    defaultTerm: 3,
    issuerLimits: [],
    offerId: 'of-uzcard-1.1',
    offerVersion: '1.1',
  },
  {
    code: 'islamic',
    ratePercent: null,
    terms: [3, 6, 12],
    posTerms: [3, 6, 12],
    qrTerms: [],
    defaultTerm: 3,
    issuerLimits: [
      { bank: 'Ипотека банк', maxTerm: 12 },
      { bank: 'Капиталбанк', maxTerm: 12 },
      { bank: 'Хамкорбанк', maxTerm: 6 },
    ],
    offerId: 'of-islamic-1.0',
    offerVersion: '1.0',
  },
];

export const productInfo = (code: ProductCode) => CATALOG.find((p) => p.code === code)!;

/** Any signed version of the product offer counts; a newer unsigned version is handled by the offer banners. */
export const productOfferSigned = (merchantId: string, code: ProductCode) =>
  db.signatures.some(
    (s) => s.merchantId === merchantId && db.offers.find((o) => o.id === s.offerId)?.document === code,
  );

const AGGREGATE_ORDER: ProductAggregate[] = ['active', 'suspended', 'pending', 'error'];

function aggregate(merchantId: string, code: ProductCode): ProductAggregate {
  const statuses: string[] = terminalsOf(merchantId)
    .map((t) => terminalView(t).products[code]?.status ?? '')
    .filter((s) => s && s !== 'rejected');
  if (!statuses.length) return 'none';
  return AGGREGATE_ORDER.find((s) => statuses.includes(s)) ?? 'error';
}

export const productsHandlers = [
  secured.get('/products', null, () => HttpResponse.json(CATALOG)),

  merchantRoute('get', '/products', { permission: 'termView' }, ({ merchant }) =>
    HttpResponse.json(
      CATALOG.map<ProductSummary>((p) => ({
        code: p.code,
        aggregate: aggregate(merchant.id, p.code),
        offerVersion: p.offerVersion,
        offerSigned: productOfferSigned(merchant.id, p.code),
      })),
    ),
  ),
];
