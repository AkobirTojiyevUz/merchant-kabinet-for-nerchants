import type { ProductCode } from '@/shared/types/domain';

/** Where a promo is in its life, as the server sees it (participation aside). */
export type PromoState = 'available' | 'scheduled' | 'finished';

export interface Promo {
  id: string;
  /** Name of the campaign, e.g. «Новогодняя рассрочка». */
  title: string;
  /** The offer in a few words, e.g. «Ставка 3% вместо 6%». */
  hook: string;
  description: string;
  product: ProductCode;
  /** Merchant rate while the promo runs; null — the product rate stays. */
  ratePercent: number | null;
  startsAt: string;
  endsAt: string;
  state: PromoState;
  joined: boolean;
  /** Terminals the promo applies to (all with the product) — only once joined. */
  terminals: number;
  sales: { count: number; turnover: number } | null;
}

export const PROMO_FILTERS = ['all', 'available', 'active', 'finished'] as const;
export type PromoFilter = (typeof PROMO_FILTERS)[number];

export interface PromoList {
  items: Promo[];
  counts: Record<PromoFilter, number>;
}
