import type { TaxIdType } from '@/shared/taxId';
import type { ISODate } from '@/shared/types/domain';

/**
 * Registration path decided by the server from the INN in the key:
 * plain sign-up, prepared by an Uzcard manager, or no terminals at the acquirer yet
 * (an operator checks the application). An INN already on the platform is refused at start
 * (`onboarding.MERCHANT_EXISTS`). The Islamic-client path is off until its official source is connected.
 */
export type RegistrationKind = 'new' | 'agent' | 'noTerminals';

/**
 * `review` — with an operator (no MID or terminal found); `rejected` comes with `rejectReason`.
 * `signed` — the application is signed, only the cabinet login is left; `approved` — an operator
 * approved it. Both finish with login, password and the platform offer: no form, no signature.
 */
export type SessionStatus =
  'data' | 'review' | 'signed' | 'approved' | 'registered' | 'rejected' | 'expired' | 'declined';

/** Statuses that finish with credentials only. */
export const FINISH_STATUSES: readonly SessionStatus[] = ['signed', 'approved'];

export interface ProcessingTerminal {
  tid: string;
  address: string;
  bank: string;
  eligible: boolean;
}

/** What an Uzcard agent prepared: branches with map points and terminals already attached. */
export interface AgentPreparation {
  name: string;
  phone: string;
  linkValidTo: ISODate;
  branches: number;
}

/** `GET /registration/agent-links/{token}`: who sent the link, shown before the key is chosen. */
export interface AgentLink {
  agent: AgentPreparation;
  brand: string | null;
}

/** The manager's link the registration started from: a long token or a short code typed by hand. */
export type AgentContext = { token: string } | { code: string };

export interface RegistrationSession {
  id: string;
  status: SessionStatus;
  kind: RegistrationKind;
  /** STIR, or PINFL of a sole proprietor (`taxIdType`). */
  inn: string;
  taxIdType?: TaxIdType | null;
  /** «YaTT Ф.И.О.» for a sole proprietor, who is also the `head`. */
  legalName: string;
  head: string;
  headShort: string;
  terminals: ProcessingTerminal[];
  acquirers: string[];
  prefill: {
    /** «Наименование компании»: the certificate's organisation name without legal form and quotes. */
    name: string;
    /** Trade name buyers see; equals the company name unless an agent set another one. */
    brand: string;
    phone: string;
    phoneVerified: boolean;
    email: string;
    login: string;
    logoLabel: string | null;
    /** Subcategory suggested from the terminals' MCC in processing; empty when unknown. */
    category: string;
  };
  agent: AgentPreparation | null;
  registeredAt: ISODate | null;
  rejectReason: string | null;
}

/** `GET /registration/platform-offer`: the version in force, public. The id changes with each version. */
export interface PlatformOffer {
  id: string;
  version: string;
  effectiveFrom: ISODate;
  /** Languages the PDF exists in. */
  languages: string[];
}

/** Tags the server attaches to keys it recognises (shown next to the certificate). */
export type KeyTag = 'agent';

export interface Tariff {
  ratePercent: number;
  /** Months the buyer pays without overpayment on the default plan */
  freeMonths: number;
  terms: { pos: number[]; qr: number[] };
}

export interface RegistrationForm {
  name: string;
  brand: string;
  category: string;
  phone: string;
  email: string;
  login: string;
  password: string;
  confirm: string;
  accepted: boolean;
}

/** Form fields written into the application before the director signs it. */
export interface ApplicationInput {
  name: string;
  brand?: string;
  category: string;
  phone: string;
  email?: string;
}

/** Canonical application: `document` (base64) is what E-IMZO signs; `text` is for reading. */
export interface ApplicationDocument {
  document: string;
  text: string;
  version: number;
}

/**
 * Only the platform offer is accepted at registration; a product offer is signed
 * with ЭЦП when the merchant first connects a terminal to that product.
 */
export interface CompletePayload {
  /** Director's attached PKCS#7 over the application document; absent for a signed or approved one. */
  pkcs7?: string;
  login: string;
  password: string;
  platformOfferAccepted: boolean;
}

/** `review` — no cabinet yet (`merchantId` null); `existingOwner` — the person already had a login. */
export interface CompleteResult {
  status: SessionStatus;
  merchantId: string | null;
  login: string | null;
  existingOwner: boolean;
}

export interface OtpSent {
  maskedPhone: string;
  expiresIn: number;
  resendIn: number;
}
export type DeclineReason = 'rate' | 'notNow' | 'later';

export const DECLINE_REASONS: readonly DeclineReason[] = ['rate', 'notNow', 'later'];
