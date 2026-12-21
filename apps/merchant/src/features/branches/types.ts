import type { ProductCode, ProductStatus } from '@/shared/types/domain';
import type { Branch } from '@/shared/types/entities';

export type BranchFilter = 'all' | 'visible' | 'unpublished' | 'archived';
export const BRANCH_FILTERS: readonly BranchFilter[] = ['all', 'visible', 'unpublished', 'archived'];

export interface BranchList {
  items: Branch[];
  counts: Record<BranchFilter, number>;
}

/** What the branch form sends: the editable part of a branch. */
export type BranchInput = Pick<
  Branch,
  'name' | 'city' | 'district' | 'address' | 'phone' | 'description' | 'hours' | 'location' | 'terminalIds'
>;

export interface TerminalOption {
  tid: string;
  model: string | null;
  address: string | null;
  branchId: string | null;
  branchName: string | null;
  /**
   * Every connected product by code (`{}` — nothing connected). Null with `hasActiveProduct` null
   * while integration-hub is down: the terminal can still be picked.
   */
  products: Partial<Record<ProductCode, ProductStatus>> | null;
  /** The branch shows in the app through any active product, TezQR alone included. */
  hasActiveProduct: boolean | null;
}

export interface ImportReport {
  id: string;
  fileName: string;
  rows: number;
  created: number;
  updated: number;
  errors: { row: number; branch: string; code: string; message: string }[];
  uploadedAt: string;
}

/** Street address nearest to a map point. */
export interface ReverseGeocode {
  /** Null when the point has no known address. */
  address: string | null;
}
