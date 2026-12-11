import type { Channel, Region } from '@/shared/types/domain';

/** Registration ends at `registered`; the rest happens in the merchant cabinet. */
export type FunnelStageCode =
  'started' | 'link_opened' | 'eds_signed' | 'registered' | 'branch_ready' | 'connected' | 'first_sale';

export interface FunnelStage {
  code: FunnelStageCode;
  count: number;
  /** Median time from the previous stage; null for the first one. */
  medianHours: number | null;
}

export interface FunnelSourceRow {
  /** Agent id, or the channel itself for aggregated rows (banks, self-service). */
  key: string;
  channel: Channel;
  name: string | null;
  drafts: number;
  registered: number;
  connected: number;
  firstSale: number;
  stuck: number | null;
}

export type StuckReason =
  'key_not_found' | 'certificate_expired' | 'no_branch' | 'no_terminals' | 'not_connected' | 'no_first_sale';

export interface StuckMerchant {
  /** Pipeline entry; registrations that have not finished have no merchant card yet. */
  id: string;
  /** Null while the registration is unfinished (no merchant card yet). */
  merchantId: string | null;
  merchantName: string;
  reason: StuckReason;
  days: number;
}

export interface FunnelReport {
  stages: FunnelStage[];
  sources: FunnelSourceRow[];
  stuck: StuckMerchant[];
}

export interface FunnelFilters {
  /** `YYYY-MM` cohort, or `last30` — registrations started in the last 30 days. */
  month: string;
  channel?: Channel;
  region?: Region;
}
