/** Entities shared by several cabinet features. Wire format = backend contract. */

export type ISODate = string;

export type ProductCode = 'uzcard' | 'islamic';
export const PRODUCTS: readonly ProductCode[] = ['uzcard', 'islamic'];

export type OfferDocument = 'platform' | ProductCode;

export type InstallmentTerm = 3 | 6 | 12;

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
  inn: string;
  roleId: string;
  /** System role code, or null for a custom role (then `roleName` is shown). */
  systemRole: SystemRole | null;
  roleName: string;
  permissions: Permission[];
  /** `all`, or the branch ids this user is limited to (cashier = one). */
  scope: 'all' | string[];
  /** Short label of the only branch for scoped users, e.g. "Бунёдкор, 5". */
  scopeLabel: string | null;
  offerDeadline: ISODate | null;
}

export interface Me {
  id: string;
  fullName: string;
  shortName: string;
  phone: string;
  login: string;
  email: string | null;
  twoFactor: boolean;
  memberships: Membership[];
}

export type OfferState = 'signing' | 'expired' | 'signed';

/** Live state of the selected legal entity: drives banners, badges and onboarding. */
export interface MerchantContext {
  id: string;
  legalName: string;
  inn: string;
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
  counters: { notifications: number; terminalsAttention: number };
  support: { phone: string; hours: string; telegram: string };
}

export type ProductStatus = 'active' | 'pending' | 'error' | 'rejected' | 'suspended';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
