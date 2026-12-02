import type { TerminalReason } from '@/features/merchants/types';
import type { ISODate, ProductCode } from '@/shared/types/domain';

export interface TerminalError {
  tid: string;
  mid: string;
  merchantId: string;
  merchantName: string;
  product: ProductCode;
  reason: TerminalReason;
  since: ISODate;
  comment: string | null;
}

export interface ReconMismatch {
  id: string;
  tid: string;
  merchantId: string;
  merchantName: string;
  /** Our status vs. what the processing whitelist says. */
  ours: 'active' | 'disabled';
  processing: 'listed' | 'absent';
}

export interface WhitelistState {
  enabled: boolean;
  rateLimitPerMinute: number;
  currentRate: number;
}

export interface MonitoringSummary {
  errors: number;
  mismatches: number;
  unfinishedRegistrations: number;
}
