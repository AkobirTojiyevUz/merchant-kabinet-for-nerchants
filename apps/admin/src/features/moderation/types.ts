import type { ISODate } from '@/shared/types/domain';

export type RejectReason = 'low_quality' | 'foreign_brand' | 'category_mismatch';

export const REJECT_REASONS: readonly RejectReason[] = ['low_quality', 'foreign_brand', 'category_mismatch'];

export interface ModerationCard {
  id: string;
  merchantId: string;
  tradeName: string;
  legalName: string;
  categoryId: string;
  website: string | null;
  logo: { url: string | null; format: string; sizeKb: number };
  submittedAt: ISODate;
}
