import type { ProductStatus } from '@/shared/types/domain';
import type { Branch, Hours } from '@/shared/types/entities';

export type BranchFilter = 'all' | 'visible' | 'unpublished' | 'archived';
export const BRANCH_FILTERS: readonly BranchFilter[] = ['all', 'visible', 'unpublished', 'archived'];

export interface BranchList {
  items: Branch[];
  counts: Record<BranchFilter, number>;
}

/** What the branch form sends: the editable part of a branch. */
export type BranchInput = Pick<
  Branch,
  'name' | 'city' | 'address' | 'phone' | 'description' | 'hours' | 'location' | 'terminalIds'
>;

export interface TerminalOption {
  tid: string;
  model: string;
  address: string;
  branchId: string | null;
  branchName: string | null;
  uzcard: ProductStatus | null;
}

export interface BranchSuggestion {
  key: string;
  address: string;
  terminalIds: string[];
  /** `existing` — an own branch already has this address; `directory` — match from the 2GIS directory. */
  match: 'existing' | 'directory';
  branchId: string | null;
  name: string;
  hours: Hours | null;
}

export interface ImportReport {
  id: string;
  fileName: string;
  rows: number;
  created: number;
  updated: number;
  errors: { row: number; branch: string; message: string }[];
  uploadedAt: string;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  address: string;
}
