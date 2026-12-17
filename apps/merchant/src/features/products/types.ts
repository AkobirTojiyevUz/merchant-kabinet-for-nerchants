import type { InstallmentTerm, ProductCode } from '@/shared/types/domain';

export interface ProductInfo {
  code: ProductCode;
  /** Merchant discount rate; null for Islamic installment (no interest). */
  ratePercent: number | null;
  terms: InstallmentTerm[];
  /** Terms applied when paying by card on the terminal. */
  posTerms: InstallmentTerm[];
  /** Terms the buyer picks when paying by QR in the UZCARD app. */
  qrTerms: InstallmentTerm[];
  defaultTerm: InstallmentTerm;
  /** Maximum term per issuing bank (reference data). */
  issuerLimits: { bank: string; maxTerm: InstallmentTerm }[];
  offerId: string;
  offerVersion: string;
  /** `AUTO` — connects right away; `PRODUCT_APPROVAL` — Uzcard approves each connection. */
  connectionMode: 'AUTO' | 'PRODUCT_APPROVAL' | null;
}

export type ProductAggregate = 'active' | 'pending' | 'error' | 'suspended' | 'none';

export interface ProductSummary {
  code: ProductCode;
  aggregate: ProductAggregate;
  offerVersion: string;
  offerSigned: boolean;
}
