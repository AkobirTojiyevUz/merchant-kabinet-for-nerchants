import { PRODUCTS, type ProductCode } from '@/shared/types/domain';

/**
 * URL names of the product pages. The product code stays the backend's (`islamic`);
 * the address follows the name merchants see («Этическая рассрочка»).
 */
const SLUGS: Record<ProductCode, string> = {
  uzcard: 'uzcard',
  islamic: 'ethical',
};

export const productSlug = (code: ProductCode) => SLUGS[code];

export const productBySlug = (slug: string | undefined) => PRODUCTS.find((code) => SLUGS[code] === slug);

/** Old addresses (`/products/islamic`) that may still sit in bookmarks. */
export const isLegacyCode = (slug: string | undefined): slug is ProductCode =>
  !!slug && PRODUCTS.includes(slug as ProductCode) && SLUGS[slug as ProductCode] !== slug;
