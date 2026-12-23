import type { InstallmentTerm, ProductAggregate, ProductCode } from '@/shared/types/domain';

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
  /** 0: none, or it is longer than this merchant's business allows. */
  defaultTerm: InstallmentTerm | 0;
  /** Maximum term per issuing bank (reference data). */
  issuerLimits: { bank: string; maxTerm: InstallmentTerm }[];
  /** null — the product has no offer (TezQR). */
  offerId: string | null;
  offerVersion: string | null;
  /** `AUTO` — connects right away; `PRODUCT_APPROVAL` — Uzcard approves each connection. */
  connectionMode: 'AUTO' | 'PRODUCT_APPROVAL' | null;
}

export type { ProductAggregate };

export interface ProductSummary {
  code: ProductCode;
  aggregate: ProductAggregate;
  offerVersion: string | null;
  offerSigned: boolean;
  /** `false`: no new terminals can be connected, see `unavailableReason`; connected ones keep working. */
  available?: boolean;
  /** `category`: the merchant's business has no installments, or none short enough for the product. */
  unavailableReason?: string | null;
  /** Terms the merchant may connect and add, ascending; empty for TezQR and an unavailable product. */
  availableTerms?: number[];
}
