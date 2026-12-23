import { cabinetPath } from '@/app/sections';
import type { MerchantNotification } from '@/shared/types/entities';

/**
 * Where the notification leads. The server names the branch itself for some branch notices and only the whole
 * list for others: the list then opens on the branches in question.
 */
export function notificationPath({ type, link, params }: MerchantNotification) {
  if (link !== cabinetPath('branches')) return link;
  if (type === 'branch_unpublished') return cabinetPath('branches', { filter: 'unpublished' });
  if (type === 'photo_rejected' && params.branch) return cabinetPath('branches', { q: params.branch });
  return link;
}
