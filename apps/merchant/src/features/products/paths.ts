import type { ProductTotals } from '@/features/terminals/status';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import type { ProductSummary } from './types';

/**
 * Islamic installment is connected in a wizard that signs its offer first; Uzcard BNPL (offer
 * signed at registration) and TezQR (no offer) are switched on per terminal right away.
 */
export const hasOfferStep = (code: ProductCode) => code === 'islamic';

/** The merchant already uses the product: its page opens on the terminal table, not the wizard. */
export const isConnected = (code: ProductCode, summary: ProductSummary | undefined, totals: ProductTotals) =>
  !hasOfferStep(code) || (!!summary?.offerSigned && totals.connected > 0);

/**
 * URL names of the product pages. The product code stays the backend's (`bnpl`, `islamic`);
 * the address follows the name merchants see («UzCard BNPL», «Этическая рассрочка», «TezQR»).
 */
const SLUGS: Record<ProductCode, string> = {
  bnpl: 'uzcard',
  islamic: 'ethical',
  tezqr: 'tezqr',
};

export const productSlug = (code: ProductCode) => SLUGS[code];

export const productBySlug = (slug: string | undefined) => PRODUCTS.find((code) => SLUGS[code] === slug);

/** Old addresses (`/products/islamic`) that may still sit in bookmarks. */
export const isLegacyCode = (slug: string | undefined): slug is ProductCode =>
  !!slug && PRODUCTS.includes(slug as ProductCode) && SLUGS[slug as ProductCode] !== slug;
