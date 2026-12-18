import type { InstallmentProduct, InstallmentTerm, ISODate, Paginated } from '@/shared/types/domain';

export type OperationStatus = 'ok' | 'refund' | 'cancel';
export const OPERATION_STATUSES: readonly OperationStatus[] = ['ok', 'refund', 'cancel'];

export interface Operation {
  id: string;
  at: ISODate;
  branchId: string | null;
  branchLabel: string | null;
  tid: string;
  rrn: string;
  /** Minor units of `currency` (tiyin for sums). */
  amount: number;
  /** ISO 4217 numeric code; 860 — sum. */
  currency: number;
  /** ISO 4217 letter code (`UZS`); null — unknown code. */
  currencyCode: string | null;
  /** null — a plain QR payment (TezQR), not an installment; `term` is 0 then. */
  product: InstallmentProduct | null;
  channel: 'card' | 'qr';
  term: InstallmentTerm | 0;
  status: OperationStatus;
  card: string;
}

export type PeriodPreset = 'today' | '7' | '30' | '90' | 'custom';
export const PERIOD_PRESETS: readonly PeriodPreset[] = ['today', '7', '30', '90', 'custom'];

export interface OperationFilters {
  period: PeriodPreset;
  /** YYYY-MM-DD, used with `custom` */
  from?: string;
  to?: string;
  branchId?: string;
  tid?: string;
  product?: InstallmentProduct;
  status?: OperationStatus;
  rrn?: string;
  page: number;
  pageSize: number;
}

export interface OperationsPage extends Paginated<Operation> {
  /** Operations are loaded from processing once a day. */
  dataAsOf: ISODate;
  /** Within the filter, sum operations only, in tiyin: successful sales, refunds and net (may be negative). */
  totals: { count: number; amount: number; refundCount: number; refundAmount: number; netAmount: number };
  /** Filter options already limited to the caller's scope. */
  facets: {
    branches: { id: string; label: string }[];
    terminals: { tid: string; branchId: string | null }[];
  };
}
