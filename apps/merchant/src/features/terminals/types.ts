import type { InstallmentTerm, ISODate, ProductCode } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';

export interface BranchOption {
  id: string;
  name: string;
  shortName: string;
}

export interface TerminalRow extends Terminal {
  branch: BranchOption | null;
}

export interface TerminalList {
  items: TerminalRow[];
  /** Non-archived branches of the entity (filter and binding select). */
  branches: BranchOption[];
  /** False: integration-hub did not answer, every `products` is null and actions are off. */
  productStatesAvailable: boolean;
}

export type HistoryEvent =
  | 'synced'
  | 'bound'
  | 'moved'
  | 'renamed'
  | 'connect'
  | 'disable'
  | 'retry'
  | 'approved'
  | 'applied'
  | 'timeout'
  | 'rejected'
  | 'condition_add'
  | 'condition_remove'
  | 'condition_swap';

export interface HistoryEntry {
  at: ISODate;
  event: HistoryEvent;
  params: Record<string, string>;
  /**
   * The member's full name for a cabinet action, «Uzcard» for a staff decision;
   * null for system events (applied, error) — the line then shows no author.
   */
  actor: string | null;
}

export interface TerminalDetails {
  terminal: TerminalRow;
  history: HistoryEntry[];
}

export type ChangeAction = 'connect' | 'disable';

/**
 * `category`: the business has no installments, or none short enough;
 * `terminal_suspended`: Uzcard stopped the terminal.
 */
export type SkipReason =
  'mcc' | 'already' | 'uzcard_error' | 'not_connected' | 'category' | 'terminal_suspended';

export interface PreviewRow {
  tid: string;
  branchName: string | null;
  skip: SkipReason | null;
}

export interface ChangePreview {
  rows: PreviewRow[];
  /** First Islamic connection: the product offer is signed in the same package. */
  /** `version` null: Dev has not published the product offer yet. */
  offerRequired: { version: string | null } | null;
  ratePercent: number | null;
}

export interface ChangeRequest {
  action: ChangeAction;
  product: ProductCode;
  tids: string[];
  /** Islamic connection: terms switched on besides the default 3 months. */
  terms?: InstallmentTerm[];
}

export type ConditionOp =
  | { op: 'add'; term: InstallmentTerm }
  | { op: 'remove'; term: InstallmentTerm }
  | { op: 'swap'; term: InstallmentTerm; newTerm: InstallmentTerm };

export interface NewTerminal {
  tid: string;
  mid: string;
  model: string | null;
  acquirerBank: string | null;
  address: string | null;
}

export interface NewTerminals {
  items: NewTerminal[];
  /** Products whose offer the entity has already signed — only these can be switched on here. */
  products: ProductCode[];
}

/** Wire form: the same fields go into the `terminalsConnect` signing document. */
export interface NewTerminalsConnect {
  tids: string[];
  products: ProductCode[];
  branchId: number | null;
}
