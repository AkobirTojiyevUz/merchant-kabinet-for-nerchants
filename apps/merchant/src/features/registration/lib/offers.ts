import type { OfferDocument, ProductCode } from '@/shared/types/domain';
import type { RegistrationKind } from '../types';

/**
 * Which offers the merchant accepts at registration. The platform offer is
 * always part of the package; product offers follow the chosen products.
 * A merchant without terminals accepts the platform offer only.
 */
export function offerPackage(kind: RegistrationKind, products: ProductCode[]): OfferDocument[] {
  if (kind === 'noTerminals') return ['platform'];
  return ['platform', ...products.filter((p) => !(kind === 'islamic' && p === 'islamic'))];
}
