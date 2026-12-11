import type { MerchantCategoryGroup, MerchantSubcategory } from '@uzcard/ui';
import type { ISODate, OfferDocument, ProductCode } from '@/shared/types/domain';

export type OfferVersionStatus = 'signing' | 'current' | 'previous' | 'withdrawn';

export interface OfferVersion {
  id: string;
  document: OfferDocument;
  version: string;
  effectiveFrom: ISODate;
  signDeadline: ISODate | null;
  signed: number;
  unsigned: number | null;
  status: OfferVersionStatus;
  fileName: string;
  /** A withdrawal is waiting for the second employee. */
  withdrawing?: boolean;
}

export interface NewOfferVersion {
  version: string;
  effectiveFrom: string;
  signDays: number;
  file: File;
}

export interface Product {
  code: ProductCode;
  /** Terms the buyer always gets. */
  baseMonths: number[];
  /** Terms the merchant may switch on additionally. */
  extraMonths: number[];
  ratePercent: number | null;
  attachTo: 'terminal';
  offerVersion: string;
  /** `hidden` — taken off the merchant storefront: no new terminals, connected ones keep working. */
  status: 'published' | 'hidden';
  /** A storefront change is waiting for the second employee. */
  pendingApproval?: boolean;
}

export interface MccEntry {
  code: string;
  description: string;
  addedAt: ISODate;
  /** A disabled entry stays in the list but no longer blocks connections. */
  enabled: boolean;
}

export interface InnStopEntry {
  /** Nine digits. */
  inn: string;
  /** Visible to Uzcard staff only; the merchant and the agent just see «Подключение недоступно». */
  reason: string;
  addedAt: ISODate;
}

export interface LocalizedText {
  ru: string;
  uz: string;
}

/**
 * A subcategory row of «Категории мерчантов» with how many merchants use it.
 * A hidden subcategory is not offered to new merchants and branches; current ones keep it.
 */
export type CategoryRow = MerchantSubcategory & { merchants: number; hidden: boolean };

export type CategoryGroupRow = Omit<MerchantCategoryGroup, 'subcategories'> & {
  subcategories: CategoryRow[];
};

/** What an administrator may change; the key and catalogue number are fixed once issued. */
export type SubcategoryInput = Pick<
  MerchantSubcategory,
  'name' | 'mcc' | 'risk' | 'acceptance' | 'installment' | 'examples'
>;

export type NewSubcategory = SubcategoryInput & {
  group: string;
  /** Second part of the key: `group.slug`. */
  slug: string;
};

export const NOTIFICATION_EVENTS = [
  'registration_agent_link',
  'registration_reminder',
  'otp',
  'password_reset',
  'staff_invite',
  'first_login_branch',
  'terminal_live',
  'terminal_connect_failed',
  'offer_new_version',
  'offer_reminder',
  'branch_photo_rejected',
  'branch_unpublished',
  'merchant_blocked',
] as const;

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

export interface NotificationChannels {
  sms: boolean;
  /** The bell in the merchant cabinet. */
  cabinet: boolean;
}

export interface NotificationTemplate {
  event: NotificationEvent;
  text: LocalizedText;
  placeholders: string[];
  updatedAt: ISODate;
  channels: NotificationChannels;
  /** Mandatory events (codes, invitations, offers) can't be switched off and always go by SMS. */
  mandatory: boolean;
  enabled: boolean;
}

export type NotificationSettings = Partial<Pick<NotificationTemplate, 'channels' | 'enabled'>>;
