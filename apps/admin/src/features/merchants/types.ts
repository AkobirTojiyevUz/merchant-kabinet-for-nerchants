import type { MerchantSubcategory } from '@uzcard/ui';
import type { Approval } from '@/features/approvals/types';
import type { Channel, ISODate, OfferDocument, PageQuery, ProductCode, Region } from '@/shared/types/domain';

export type MerchantStatus = 'active' | 'blocked';

export type TerminalStatus = 'active' | 'pending' | 'error' | 'rejected' | 'suspended';

export type TerminalReason =
  | 'whitelist_timeout'
  | 'mcc_stoplist'
  | 'merchant_blocked'
  | 'offer_expired'
  | 'mid_closed'
  | 'product_api_down';

export interface ChannelBinding {
  channel: Channel;
  /** Agent or bank the merchant is credited to; absent for self/landing. */
  owner?: { id: string; name: string };
  since: ISODate;
}

export interface TerminalCounters {
  total: number;
  active: number;
  /** Offer signed, whitelist command not confirmed yet. */
  pending: number;
  error: number;
  rejected: number;
}

export interface MerchantListItem {
  id: string;
  name: string;
  inn: string;
  region: Region;
  status: MerchantStatus;
  binding: ChannelBinding;
  products: ProductCode[];
  terminals: TerminalCounters;
  unsignedOffers: number;
}

export interface MerchantOffer {
  document: OfferDocument;
  version: string;
  signedAt: ISODate | null;
  signDeadline: ISODate | null;
}

export interface Terminal {
  tid: string;
  mid: string;
  product: ProductCode;
  status: TerminalStatus;
  reason?: TerminalReason;
  reasonParams?: Record<string, string>;
}

export interface ChannelEvent {
  at: ISODate;
  binding: ChannelBinding;
  by: string;
  note?: string;
}

export interface MerchantDetails extends MerchantListItem {
  /** Subcategory key from «Категории мерчантов», e.g. `electronics.mobile_phones`. */
  category: string;
  director: string;
  phone: string;
  registeredAt: ISODate;
  offers: MerchantOffer[];
  terminalList: Terminal[];
  channelHistory: ChannelEvent[];
  pendingApproval: Approval | null;
}

/** Detail as served: the stored subcategory key comes resolved to its catalogue entry. */
export type MerchantWithCategory = MerchantDetails & { subcategory: MerchantSubcategory | null };

export interface MerchantFilters extends PageQuery {
  search?: string;
  status?: MerchantStatus;
  channel?: Channel;
  region?: Region;
}

export type ReassignReason = 'agent_left' | 'binding_mistake' | 'channel_dispute';

export interface ReassignPayload {
  channel: Channel;
  ownerId?: string;
  reason: ReassignReason;
  comment?: string;
}

export interface ChannelOwnerOption {
  id: string;
  name: string;
  channel: Extract<Channel, 'agent' | 'bank'>;
}
