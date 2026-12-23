import { PRODUCTS, type ProductCode, type ProductStatus } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';

export type CellStatus = ProductStatus | 'none' | 'nofit' | 'unknown';
export type OverallStatus = ProductStatus | 'none' | 'unknown';

export const OVERALL_ORDER: readonly ProductStatus[] = [
  'error',
  'rejected',
  'suspended',
  'pending',
  'active',
];

/** False while integration-hub is down: product states are unknown and no action is offered. */
export const statesKnown = (t: Terminal) => t.products !== null;

export const productOf = (t: Terminal, product: ProductCode) => t.products?.[product] ?? null;

/** What a product cell shows: absent product is «Не подключён», or «Не подходит» when the MCC is rejected. */
export function cellStatus(t: Terminal, product: ProductCode): CellStatus {
  if (!statesKnown(t)) return 'unknown';
  const state = productOf(t, product);
  if (state) return state.status;
  return product === 'islamic' && isMccRejected(t) ? 'nofit' : 'none';
}

/** First present among both products by severity; «Без продуктов» otherwise. */
export function overallStatus(t: Terminal): OverallStatus {
  if (!statesKnown(t)) return 'unknown';
  const statuses = PRODUCTS.map((p) => productOf(t, p)?.status);
  return OVERALL_ORDER.find((s) => statuses.includes(s)) ?? 'none';
}

/**
 * The terminal belongs to a status tab: any of its products is in that state. The home page counts the same way,
 * so its figures and the filtered list always match.
 */
export const inStatus = (t: Terminal, status: OverallStatus) =>
  overallStatus(t) === status || PRODUCTS.some((p) => productOf(t, p)?.status === status);

/** Processing turned the MCC down: no installment product fits this terminal. */
export const isMccRejected = (t: Terminal) =>
  t.products?.bnpl?.status === 'rejected' && t.products.bnpl.reason === 'mcc_not_allowed';

export const isPending = (t: Terminal) => PRODUCTS.some((p) => productOf(t, p)?.status === 'pending');

const BLOCKED_REASONS: readonly (string | null | undefined)[] = ['merchant_blocked', 'terminal_suspended'];

/**
 * The organisation is blocked or the terminal is suspended: every product waits for the unblocking and comes back
 * by itself, so connecting, retrying and changing terms make no sense.
 */
export const isBlocked = (t: Terminal) =>
  PRODUCTS.some((p) => BLOCKED_REASONS.includes(productOf(t, p)?.reason));

/** The product can be switched on: states are known, it is absent, the MCC fits and nothing is blocked. */
export const canConnect = (t: Terminal, product: ProductCode) =>
  statesKnown(t) && !productOf(t, product) && !isMccRejected(t) && !isBlocked(t);

export interface ProductTotals {
  total: number;
  connected: number;
  active: number;
  error: number;
  rejected: number;
  suspended: number;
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
    suspended: count('suspended'),
    suitable: terminals.filter((t) => !isMccRejected(t)).length,
  };
}
