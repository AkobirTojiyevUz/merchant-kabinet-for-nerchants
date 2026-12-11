import type { LocalizedName, MerchantSubcategory } from '@uzcard/ui';
import type { Approval } from '@/features/approvals/types';
import type { Channel, ISODate, OfferDocument, PageQuery, ProductCode, Region } from '@/shared/types/domain';

export type MerchantStatus = 'active' | 'blocked';

/** `not_connected` — attached to a branch, but the merchant has not connected it to a product yet. */
export type TerminalStatus = 'active' | 'pending' | 'error' | 'rejected' | 'suspended' | 'not_connected';

export type TerminalReason =
  | 'whitelist_timeout'
  | 'mcc_stoplist'
  | 'merchant_blocked'
  | 'offer_expired'
  | 'mid_closed'
  | 'product_api_down'
  | 'admin_suspended';

/** How far the merchant got after registration; the cabinet drives every step. */
export type MerchantStage = 'registered' | 'branch_added' | 'terminals_attached' | 'connected' | 'first_sale';

export const MERCHANT_STAGES: readonly MerchantStage[] = [
  'registered',
  'branch_added',
  'terminals_attached',
  'connected',
  'first_sale',
];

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
  notConnected: number;
}

export interface CategoryLabel {
  group: LocalizedName;
  subcategory: LocalizedName;
}

export interface MerchantListItem {
  id: string;
  name: string;
  /** Trade name buyers see in the UZCARD app; the first branch is named after it. */
  brand: string;
  inn: string;
  region: Region;
  /** Subcategory key from «Категории мерчантов», e.g. `electronics.mobile_phones`. */
  category: string;
  status: MerchantStatus;
  stage: MerchantStage;
  binding: ChannelBinding;
  products: ProductCode[];
  terminals: TerminalCounters;
  branches: number;
  /** Branches were prepared by the agent in the merchant draft. */
  branchesByAgent: boolean;
  unsignedOffers: number;
}

/** List row as served: the category key comes with its names. */
export type MerchantRow = MerchantListItem & { categoryName: CategoryLabel | null };

export interface MerchantOffer {
  document: OfferDocument;
  version: string;
  signedAt: ISODate | null;
  signDeadline: ISODate | null;
}

export interface Terminal {
  tid: string;
  mid: string;
  /** Null until the merchant connects the terminal to a product. */
  product: ProductCode | null;
  branchId: string | null;
  status: TerminalStatus;
  reason?: TerminalReason;
  reasonParams?: Record<string, string>;
  /** A suspension is waiting for the second employee. */
  awaitingApproval?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  region: Region;
  district: string;
  location: { lat: number; lng: number } | null;
  hours: { days: 'weekdays' | 'mon_sat' | 'daily'; from: string; to: string } | null;
  photos: number;
  photosApproved: boolean;
  /** Hidden from the UZCARD app by an Uzcard employee. */
  hidden: boolean;
  addedBy: { kind: 'agent' | 'merchant'; name: string };
}

export type BranchVisibility = 'live' | 'unpublished' | 'hidden';

export type BranchView = Branch & { visibility: BranchVisibility; terminals: number };

export type MerchantUserRole = 'owner' | 'accountant' | 'cashier';
export type MerchantUserStatus = 'active' | 'locked' | 'invited' | 'blocked';

/** Merchant-cabinet account; support resets access but never sees passwords. */
export interface MerchantUser {
  id: string;
  name: string;
  role: MerchantUserRole;
  login: string | null;
  phone: string;
  branchName?: string;
  status: MerchantUserStatus;
  twoFactor: boolean;
  twoFactorResetPending?: boolean;
  lastLoginAt: ISODate | null;
}

export type MerchantEventKind =
  | 'link_sent'
  | 'eds_signed'
  | 'registered'
  | 'branch_added'
  | 'terminals_connected'
  | 'first_sale'
  | 'owner_login'
  | 'login_locked';

export interface MerchantEvent {
  id: string;
  at: ISODate;
  kind: MerchantEventKind;
  params?: Record<string, string>;
}

export interface ChannelEvent {
  at: ISODate;
  binding: ChannelBinding;
  by: string;
  note?: string;
}

export interface MerchantDetails extends MerchantListItem {
  director: string;
  phone: string;
  email: string;
  ownerLogin: string;
  registeredAt: ISODate;
  /** When each post-registration step was reached. */
  journey: Partial<Record<MerchantStage, ISODate>>;
  offers: MerchantOffer[];
  terminalList: Terminal[];
  branchList: Branch[];
  users: MerchantUser[];
  events: MerchantEvent[];
  channelHistory: ChannelEvent[];
  pendingApproval: Approval | null;
}

/** Detail as served: category resolved, branches with their publication state. */
export type MerchantWithCategory = Omit<MerchantDetails, 'branchList'> & {
  subcategory: MerchantSubcategory | null;
  categoryName: CategoryLabel | null;
  branchList: BranchView[];
};

export interface MerchantFilters extends PageQuery {
  search?: string;
  status?: MerchantStatus;
  channel?: Channel;
  region?: Region;
  /** Category group key, e.g. `electronics`. */
  group?: string;
  /** Full subcategory key, e.g. `electronics.mobile_phones`. */
  category?: string;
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

export type MerchantUserAction =
  'unlock' | 'reset_password' | 'resend_invite' | 'end_sessions' | 'block' | 'unblock' | 'reset_2fa';
