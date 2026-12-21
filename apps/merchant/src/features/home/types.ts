import type { Operation } from '@/features/operations/types';
import type { InstallmentTerm, ISODate, ProductCode } from '@/shared/types/domain';

export type ProductAggregate = 'active' | 'pending' | 'error' | 'suspended' | 'none';

export type ChecklistStep =
  'offers' | 'terminals' | 'branches' | 'firstSale' | 'logo' | 'cashiers' | 'materials';

export interface ChecklistItem {
  step: ChecklistStep;
  done: boolean;
  /** Values for the localised sub-line, e.g. `{ active: '4', total: '6' }`. */
  params: Record<string, string>;
}

export type AttentionKind =
  'blocked' | 'terminalErrors' | 'suspended' | 'offer' | 'unpublishedBranches' | 'newTerminals';

/**
 * Cabinet state that does not depend on the operations service. While integration-hub is down
 * (`productStatesAvailable: false`) the state-dependent counts and `products` are null.
 */
export interface Overview {
  /**
   * Each count is the terminals with at least one product in that state, so one terminal can sit
   * in several counts (BNPL active and Islamic error): never derive one count from the others.
   */
  terminals: {
    total: number;
    active: number | null;
    error: number | null;
    rejected: number | null;
    suspended: number | null;
  };
  branches: number;
  newTerminals: number;
  /** Every catalogue product by code (bnpl, islamic, tezqr, …); `none` when nothing is connected. */
  products: Partial<Record<ProductCode, ProductAggregate>> | null;
  productStatesAvailable: boolean;
  /** Open issues by kind, only those with a non-zero count. */
  attention: { kind: AttentionKind; count: number }[];
  checklist: ChecklistItem[];
}

export type DashboardPeriod = 7 | 30 | 90;
export const DASHBOARD_PERIODS: readonly DashboardPeriod[] = [7, 30, 90];

export interface Metric {
  /** Amounts in tiyin; counts and shares as is. */
  value: number;
  /** Change vs the previous period: percent, or percentage points for shares. */
  delta: number | null;
}

export interface SeriesPoint {
  from: ISODate;
  to: ISODate;
  /** Turnover in tiyin. */
  bnpl: number;
  islamic: number;
  count: number;
}

export interface Dashboard {
  dataAsOf: ISODate;
  granularity: 'day' | 'week';
  /** Sum sales only; `netAmount` = turnover − refundAmount and may be negative. */
  kpis: {
    turnover: Metric;
    count: Metric;
    average: Metric;
    qrShare: Metric;
    refundCount: Metric;
    refundAmount: Metric;
    netAmount: Metric;
  };
  series: SeriesPoint[];
  /** `amount` in tiyin. */
  branches: { branchId: string | null; label: string; amount: number; share: number }[];
  terms: { term: InstallmentTerm; share: number }[];
  recent: Operation[];
}
