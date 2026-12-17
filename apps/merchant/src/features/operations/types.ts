import type { InstallmentTerm, ISODate, Paginated, ProductCode } from '@/shared/types/domain';

export type OperationStatus = 'ok' | 'refund' | 'cancel';
export const OPERATION_STATUSES: readonly OperationStatus[] = ['ok', 'refund', 'cancel'];

export interface Operation {
  id: string;
  at: ISODate;
  branchId: string | null;
  branchLabel: string | null;
  tid: string;
  rrn: string;
  /** Tiyin. */
  amount: number;
  /** null — a plain QR payment (TezQR), not an installment; `term` is 0 then. */
  product: ProductCode | null;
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
  product?: ProductCode;
  status?: OperationStatus;
  rrn?: string;
  page: number;
  pageSize: number;
}

export interface OperationsPage extends Paginated<Operation> {
  /** Operations are loaded from processing once a day. */
  dataAsOf: ISODate;
  /** Successful operations within the filter; `amount` in tiyin. */
  totals: { count: number; amount: number };
  /** Filter options already limited to the caller's scope. */
  facets: {
    branches: { id: string; label: string }[];
    terminals: { tid: string; branchId: string | null }[];
  };
}
