import type { ISODate, OfferDocument, ProductCode } from '@/shared/types/domain';

/**
 * Registration path decided by the server from the INN in the key:
 * plain sign-up, prepared by an Uzcard manager, existing Islamic installment client
 * (signature only), INN already on the platform, or no terminals at the acquirer yet.
 */
export type RegistrationKind = 'new' | 'agent' | 'islamic' | 'exists' | 'noTerminals';

export type SessionStatus = 'fetching' | 'data' | 'registered' | 'declined';

export interface ProcessingTerminal {
  tid: string;
  address: string;
  bank: string;
  eligible: boolean;
}

export interface AgentPreparation {
  name: string;
  phone: string;
  linkValidTo: ISODate;
  branches: number;
  cashiers: { name: string; branch: string }[];
}

export interface RegistrationSession {
  id: string;
  status: SessionStatus;
  kind: RegistrationKind;
  inn: string;
  legalName: string;
  head: string;
  headShort: string;
  /** null while processing is still being asked for terminals */
  terminals: ProcessingTerminal[] | null;
  acquirers: string[];
  prefill: {
    name: string;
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
}

/** Tags the server attaches to keys it recognises (shown next to the certificate). */
export type KeyTag = 'agent' | 'islamic';

export interface Tariff {
  ratePercent: number;
  /** Months the buyer pays without overpayment on the default plan */
  freeMonths: number;
  terms: { pos: number[]; qr: number[] };
}

export interface RegistrationForm {
  name: string;
  category: string;
  phone: string;
  email: string;
  login: string;
  password: string;
  confirm: string;
  products: ProductCode[];
  accepted: boolean;
  inviteCashiers: boolean;
}

export interface CompletePayload {
  name: string;
  category: string;
  phone: string;
  email: string;
  login: string;
  password: string;
  logoName: string | null;
  products: ProductCode[];
  acceptedOffers: OfferDocument[];
  inviteCashiers: boolean;
}

export type DeclineReason = 'rate' | 'notNow' | 'later';

export const DECLINE_REASONS: readonly DeclineReason[] = ['rate', 'notNow', 'later'];
