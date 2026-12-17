import { PRODUCTS, type InstallmentTerm, type ProductCode, type ProductStatus } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';

export type CellStatus = ProductStatus | 'none' | 'nofit';
export type OverallStatus = ProductStatus | 'none';

export const OVERALL_ORDER: readonly ProductStatus[] = [
  'error',
  'rejected',
  'suspended',
  'pending',
  'active',
];

export const ISLAMIC_TERMS: readonly InstallmentTerm[] = [3, 6, 12];
export const DEFAULT_TERM: InstallmentTerm = 3;

export const productOf = (t: Terminal, product: ProductCode) => t.products[product];

/** What a product cell shows: absent product is «Не подключён», or «Не подходит» when the MCC is rejected. */
export function cellStatus(t: Terminal, product: ProductCode): CellStatus {
  const state = productOf(t, product);
  if (state) return state.status;
  return product === 'islamic' && isMccRejected(t) ? 'nofit' : 'none';
}

/** First present among both products by severity; «Без продуктов» otherwise. */
export function overallStatus(t: Terminal): OverallStatus {
  const statuses = PRODUCTS.map((p) => t.products[p]?.status);
  return OVERALL_ORDER.find((s) => statuses.includes(s)) ?? 'none';
}

/** Processing turned the MCC down: no installment product fits this terminal. */
export const isMccRejected = (t: Terminal) =>
  t.products.bnpl?.status === 'rejected' && t.products.bnpl.reason === 'mcc_not_allowed';

export const isPending = (t: Terminal) => PRODUCTS.some((p) => t.products[p]?.status === 'pending');

export interface ProductTotals {
  total: number;
  connected: number;
  active: number;
  error: number;
  rejected: number;
  suitable: number;
}

export function totalsFor(terminals: Terminal[], product: ProductCode): ProductTotals {
  const states = terminals.map((t) => productOf(t, product));
  const count = (status: ProductStatus) => states.filter((s) => s?.status === status).length;
  return {
    total: terminals.length,
    connected: states.filter((s) => s && s.status !== 'rejected').length,
    active: count('active'),
    error: count('error'),
    rejected: count('rejected'),
    suitable: terminals.filter((t) => !isMccRejected(t)).length,
  };
}
