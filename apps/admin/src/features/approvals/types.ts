import type { ISODate, StaffRef } from '@/shared/types/domain';

export type ApprovalKind =
  | 'merchant_block'
  | 'merchant_unblock'
  | 'channel_reassign'
  | 'whitelist_remove'
  | 'offer_publish'
  | 'offer_withdraw'
  | 'product_hide'
  | 'product_show'
  | 'bank_block'
  | 'bank_unblock'
  | 'terminal_suspend'
  | 'merchant_2fa_reset';

export interface Approval {
  id: string;
  kind: ApprovalKind;
  /** Human-readable target, already resolved by the backend: merchant name, TID, offer version. */
  target: string;
  merchantId?: string;
  reason: string;
  createdBy: StaffRef;
  createdAt: ISODate;
}
