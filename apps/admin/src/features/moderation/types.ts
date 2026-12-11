import type { ISODate } from '@/shared/types/domain';

export type RejectReason = 'low_quality' | 'foreign_brand' | 'category_mismatch';

export const REJECT_REASONS: readonly RejectReason[] = ['low_quality', 'foreign_brand', 'category_mismatch'];

export type PhotoRejectReason = 'not_branch' | 'low_quality';

export const PHOTO_REJECT_REASONS: readonly PhotoRejectReason[] = ['not_branch', 'low_quality'];

/** Where the card came from: the registration form, the agent's draft or a logo change in the profile. */
export type CardSource =
  | { kind: 'registration'; at: ISODate }
  | { kind: 'agent_draft'; agentName: string }
  | { kind: 'logo_change'; at: ISODate };

export interface ModerationCard {
  id: string;
  merchantId: string;
  tradeName: string;
  legalName: string;
  /** Subcategory key the merchant chose. */
  category: string;
  source: CardSource;
  logo: { url: string | null; format: string; sizeKb: number };
  submittedAt: ISODate;
}

/** New photos of one branch; the first one becomes the cover in the UZCARD app. */
export interface BranchPhotoReview {
  id: string;
  merchantId: string;
  merchantName: string;
  branchName: string;
  address: string;
  uploadedBy: { kind: 'agent' | 'merchant'; name: string };
  photos: number;
  submittedAt: ISODate;
}
