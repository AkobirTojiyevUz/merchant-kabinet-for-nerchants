/**
 * «Категории мерчантов» — the two-level reference both cabinets share.
 * A merchant picks a subcategory; its MCC, risk, acceptance status and
 * installment availability come with it (GET /merchant-categories).
 */

export type CategoryRisk = 'low' | 'medium' | 'high';
/** `review` — extra documents (licence, business model) are checked at onboarding. */
export type CategoryAcceptance = 'allowed' | 'review' | 'forbidden';
/** `full` — up to 12 months; `short` — 4 payments / 30 days for small receipts; `none` — not offered. */
export type CategoryInstallment = 'full' | 'short' | 'none';

export interface LocalizedName {
  ru: string;
  uz: string;
}

export interface MerchantSubcategory {
  /** Catalogue number, e.g. `04.02`. */
  code: string;
  /** Stable machine key `category.subcategory`: names may change, the key never does. */
  key: string;
  name: LocalizedName;
  mcc: string;
  risk: CategoryRisk;
  acceptance: CategoryAcceptance;
  installment: CategoryInstallment;
  examples: string;
}

export interface MerchantCategoryGroup {
  code: string;
  key: string;
  name: LocalizedName;
  subcategories: MerchantSubcategory[];
}

export const CATEGORY_RISKS: readonly CategoryRisk[] = ['low', 'medium', 'high'];
export const CATEGORY_ACCEPTANCE: readonly CategoryAcceptance[] = ['allowed', 'review', 'forbidden'];
export const CATEGORY_INSTALLMENT: readonly CategoryInstallment[] = ['full', 'short', 'none'];

/** The subcategory and its parent for a stored key, or `undefined` for an unknown key. */
export function findSubcategory<G extends MerchantCategoryGroup>(groups: readonly G[], key: string) {
  for (const group of groups) {
    const subcategory = group.subcategories.find((s) => s.key === key);
    if (subcategory) return { group, subcategory: subcategory as G['subcategories'][number] };
  }
  return undefined;
}
