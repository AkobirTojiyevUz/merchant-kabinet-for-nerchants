import type { TaxIdType } from '../taxId';

/**
 * Entities shared by several cabinet features. Wire format = MERCHANT-BFF contract (camelCase),
 * except ids: int64 ids arrive as numbers and are kept as strings (`shared/api.ts`).
 */

/** ISO 8601, UTC. Shown in Tashkent time (`formatDate`). */
export type ISODate = string;

/** Installment products: they have an offer, terms and sales. */
export type InstallmentProduct = 'bnpl' | 'islamic';
export const INSTALLMENT_PRODUCTS: readonly InstallmentProduct[] = ['bnpl', 'islamic'];

/**
 * Catalogue codes (`GET /products`), connected per terminal. TezQR is a plain QR payment:
 * no offer, no terms, connected with the owner's signature only. Uzcard BNPL was `uzcard` before.
 */
export type ProductCode = InstallmentProduct | 'tezqr';
export const PRODUCTS: readonly ProductCode[] = [...INSTALLMENT_PRODUCTS, 'tezqr'];

export const isInstallment = (code: ProductCode): code is InstallmentProduct =>
  (INSTALLMENT_PRODUCTS as readonly ProductCode[]).includes(code);

export type OfferDocument = 'platform' | InstallmentProduct;
export const OFFER_DOCUMENTS: readonly OfferDocument[] = ['platform', ...INSTALLMENT_PRODUCTS];

export type InstallmentTerm = 3 | 6 | 9 | 12;

/** Permission keys a merchant role can carry (owner has all + signing + staff). */
export type Permission = 'profile' | 'branches' | 'termView' | 'termManage' | 'ops' | 'export';
export const PERMISSIONS: readonly Permission[] = [
  'profile',
  'branches',
  'termView',
  'termManage',
  'ops',
  'export',
];

export type SystemRole = 'owner' | 'manager' | 'accountant' | 'cashier';

export interface Membership {
  merchantId: string;
  legalName: string;
  /** STIR of an organisation or PINFL of a sole proprietor. */
  inn: string;
  /** Not sent by `/me` yet: `taxIdTypeOf` then goes by the length. */
  taxIdType?: TaxIdType | null;
  merchantStatus: 'active' | 'blocked' | null;
  roleId: string;
  /** System role code, or null for a custom role (then `roleName` is shown). */
  systemRole: SystemRole | null;
  roleName: string;
  owner: boolean;
  permissions: Permission[];
  /** `all`, or the branch ids this user is limited to (cashier = one). */
  scope: 'all' | string[];
  /** Short label of the only branch for scoped users, e.g. "Бунёдкор, 5". */
  scopeLabel: string | null;
  /** Always null for now: offers live in the product service (see `context.pendingOffer`). */
  offerDeadline: ISODate | null;
  /** Grows when the role or scope changes: the cabinet reloads `/me` and the context. */
  rolesVersion: number;
}

export interface Me {
  id: string;
  login: string | null;
  fullName: string;
  shortName: string;
  phone: string | null;
  phoneMasked: string | null;
  email: string | null;
  twoFactor: boolean;
  lastLoginAt: ISODate | null;
  memberships: Membership[];
}

/**
 * `signing` — still within the signing period; `expired` — the deadline passed (as in notifications).
 */
export type OfferState = 'signing' | 'expired';

/** Live state of the selected legal entity: drives banners, badges and onboarding. */
export interface MerchantContext {
  id: string;
  legalName: string;
  inn: string;
  /** `PINFL`: a sole proprietor, `inn` carries the PINFL. */
  taxIdType?: TaxIdType | null;
  tradeName: string;
  status: 'active' | 'blocked';
  block: { reason: string; since: ISODate } | null;
  pendingOffer: { document: OfferDocument; version: string; deadline: ISODate; state: OfferState } | null;
  /**
   * First-run guide for the owner: `branch` — no live branch with a terminal yet;
   * `connect` — an Uzcard agent prepared branches and terminals, nothing is connected to a product.
   */
  needsSetup: {
    stage: 'branch' | 'connect';
    branches: number;
    unboundTerminals: number;
    preparedBy: string | null;
  } | null;
  /**
   * `notifications` — unread ones that need an action (not every unread one); null when the
   * notification service did not answer. Not for display: the list has its own count, see `useActionableCount`.
   */
  counters: { notifications: number | null; terminalsAttention: number };
  /** Every catalogue product by code; null while product states are unknown. */
  products?: Partial<Record<ProductCode, ProductAggregate>> | null;
  /** Support contacts: shown instead of the chat while the chat is off. */
  support: { phone: string; hours: string; telegram: string };
}

export type ProductStatus = 'active' | 'pending' | 'error' | 'rejected' | 'suspended';

/** A product across all terminals of the merchant; `none` — connected on none. */
export type ProductAggregate = 'active' | 'pending' | 'error' | 'suspended' | 'none';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
