import type { InstallmentTerm, ProductCode } from '@/shared/types/domain';

export interface ProductInfo {
  code: ProductCode;
  /** Merchant discount rate; null — none (TezQR). */
  ratePercent: number | null;
  terms: InstallmentTerm[];
  /** Terms applied when paying by card on the terminal. */
  posTerms: InstallmentTerm[];
  /** Terms the buyer picks when paying by QR in the UZCARD app. */
  qrTerms: InstallmentTerm[];
  /** 0 — no terms (TezQR). */
  defaultTerm: InstallmentTerm | 0;
  /** Maximum term per issuing bank (reference data). */
  issuerLimits: { bank: string; maxTerm: InstallmentTerm }[];
  /** null — the product has no offer (TezQR). */
  offerId: string | null;
  offerVersion: string | null;
  /** `AUTO` — connects right away; `PRODUCT_APPROVAL` — Uzcard approves each connection. */
  connectionMode: 'AUTO' | 'PRODUCT_APPROVAL' | null;
}

export type ProductAggregate = 'active' | 'pending' | 'error' | 'suspended' | 'none';

export interface ProductSummary {
  code: ProductCode;
  aggregate: ProductAggregate;
  offerVersion: string | null;
  offerSigned: boolean;
}
