import type { ProductStatus } from '@/shared/types/domain';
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
  /** UzCard BNPL status on the terminal; null — not connected; `unknown` — integration-hub is down. */
  bnpl: ProductStatus | 'unknown' | null;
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
