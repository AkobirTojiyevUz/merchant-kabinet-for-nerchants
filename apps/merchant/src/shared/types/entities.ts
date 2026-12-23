import type { InstallmentTerm, ISODate, OfferDocument, ProductCode, ProductStatus } from './domain';

/** Product state of a terminal, from integration-hub: suspension (blocked merchant, expired offer) applied. */
export interface TerminalProduct {
  status: ProductStatus;
  reason: TerminalReason | null;
  reasonParams?: Record<string, string>;
  updatedAt: ISODate;
}

export type TerminalReason =
  | 'processing_timeout'
  | 'processing_rejected'
  | 'approval_rejected'
  | 'mcc_not_allowed'
  /** The whole organisation is blocked. */
  | 'merchant_blocked'
  /** This terminal was stopped by Uzcard. */
  | 'terminal_suspended'
  | 'offer_expired';

export interface IslamicCondition {
  term: InstallmentTerm;
  source: 'default' | 'merchant';
  /** `suspended`: the product itself is, the term comes back with it. */
  status: 'pending' | 'active' | 'suspended';
}

export interface Terminal {
  tid: string;
  /** The merchant's own label («Касса 1»); null — the cabinet shows the TID. */
  name: string | null;
  mid: string;
  /** Filled from the bank's register; null until the bank sends it. */
  model: string | null;
  acquirerBank: string | null;
  address: string | null;
  mcc: string | null;
  branchId: string | null;
  /**
   * Every catalogue code; null — not connected. The whole field is null while
   * integration-hub is down (`productStatesAvailable: false`): states are unknown.
   */
  products: {
    bnpl: TerminalProduct | null;
    islamic: (TerminalProduct & { conditions: IslamicCondition[] }) | null;
    tezqr: TerminalProduct | null;
  } | null;
}

export type Weekday = 'weekdays' | 'saturday' | 'sunday';

/** "10:00–21:00", "off" (day off) or "" (not filled). */
export type Hours = Record<Weekday, string>;

export interface BranchPhoto {
  id: string;
  /**
   * `ok` — permanent public link, safe to cache; `review` / `rejected` — signed for an hour,
   * refetch the branch when it fails. Null: no file, or the file service did not answer.
   */
  url: string | null;
  label: string;
  status: 'ok' | 'review' | 'rejected';
}

export type BranchPublication =
  | { state: 'visible' }
  | { state: 'archived' }
  | {
      state: 'unpublished';
      reason: 'merchant_blocked' | 'hidden' | 'no_location' | 'no_photo' | 'no_active_terminal';
    };

export interface Branch {
  id: string;
  name: string;
  shortName: string;
  /** null until the merchant picks one (branches imported from the bank register). */
  city: string | null;
  /** District key (`useBranchLabels().district`); null until the merchant picks one. */
  district: string | null;
  address: string;
  phone: string | null;
  description: string | null;
  hours: Hours;
  location: { lat: number; lng: number } | null;
  photos: BranchPhoto[];
  archived: boolean;
  /** Taken off the UZCARD app by the merchant; stays hidden until published again. */
  hidden: boolean;
  terminalIds: string[];
  publication: BranchPublication;
}

export type OfferSignatureState = 'signed' | 'awaiting' | 'overdue' | 'archived' | 'notConnected';

export interface OfferRecord {
  id: string;
  document: OfferDocument;
  version: string;
  effectiveFrom: ISODate;
  signDeadline: ISODate | null;
  state: OfferSignatureState;
  signedAt: ISODate | null;
  docNumber: string | null;
  changes: { clause: string; title: string; text: string }[];
}

/** Only a version waiting for a signature can be signed; an archived one answers 409 `OFFER_NOT_SIGNABLE`. */
export const isSignable = (offer: Pick<OfferRecord, 'state'>) =>
  offer.state === 'awaiting' || offer.state === 'overdue';

/** `new_terminals` and `logo_approved` are in the contract but not sent yet. */
export type NotificationType =
  | 'terminal_active'
  | 'terminal_error'
  | 'new_terminals'
  | 'photo_rejected'
  | 'branch_unpublished'
  | 'first_login_branch'
  | 'offer_new_version'
  | 'offer_reminder'
  | 'merchant_blocked'
  | 'logo_approved';

export interface MerchantNotification {
  id: string;
  type: NotificationType;
  actionable: boolean;
  read: boolean;
  createdAt: ISODate;
  /** Interpolation values for the localised title/body (`notifications:type.{type}.*`). */
  params: Record<string, string>;
  /** In-app link the CTA opens, e.g. "/cabinet/terminals?tid=10000202". */
  link: string | null;
}

export type { ProductCode };
