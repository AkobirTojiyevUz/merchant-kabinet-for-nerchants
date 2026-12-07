import type { MerchantCategoryGroup, MerchantSubcategory } from '@uzcard/ui';
import type { ISODate, OfferDocument, ProductCode } from '@/shared/types/domain';

export type OfferVersionStatus = 'signing' | 'current' | 'previous';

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
  status: 'published' | 'draft';
}

export interface MccEntry {
  code: string;
  description: string;
  addedAt: ISODate;
}

export interface LocalizedText {
  ru: string;
  uz: string;
}

/** A subcategory row of «Категории мерчантов» with how many merchants use it. */
export type CategoryRow = MerchantSubcategory & { merchants: number };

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

export type NotificationEvent =
  | 'terminal_connect_failed'
  | 'offer_new_version'
  | 'offer_reminder'
  | 'terminal_live'
  | 'branch_unpublished'
  | 'merchant_blocked';

export interface NotificationTemplate {
  event: NotificationEvent;
  text: LocalizedText;
  placeholders: string[];
  updatedAt: ISODate;
}
