import { formatDate, type Tone } from '@uzcard/ui';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { MerchantNotification, NotificationType } from '@/shared/types/entities';

export const NOTIFICATION_TONE: Record<NotificationType, Tone> = {
  terminal_error: 'error',
  offer_new_version: 'warning',
  new_terminals: 'info',
  branch_unpublished: 'warning',
  terminal_active: 'success',
  photo_rejected: 'danger',
  logo_approved: 'success',
};

/** Title, description and CTA label of a notification in the current language. */
export function useNotificationText() {
  const { t } = useTranslation('notifications');

  return useCallback(
    (n: MerchantNotification) => {
      const values = {
        tid: n.params.tid ?? '',
        version: n.params.version ?? '',
        branch: n.params.branch ?? '',
        count: Number(n.params.count ?? 0),
        date: n.params.deadline ? formatDate(n.params.deadline) : '',
      };
      const texts: Record<NotificationType, { title: string; body: string; cta: string | null }> = {
        terminal_error: {
          title: t('type.terminal_error.title', values),
          body: t('type.terminal_error.body'),
          cta: t('type.terminal_error.cta'),
        },
        offer_new_version: {
          title: t('type.offer_new_version.title', values),
          body:
            n.params.state === 'expired'
              ? t('type.offer_new_version.bodyExpired')
              : t('type.offer_new_version.body', values),
          cta: t('type.offer_new_version.cta'),
        },
        new_terminals: {
          title: t('type.new_terminals.title', values),
          body: t('type.new_terminals.body'),
          cta: t('type.new_terminals.cta'),
        },
        branch_unpublished: {
          title: t('type.branch_unpublished.title', values),
          body: t('type.branch_unpublished.body'),
          cta: t('type.branch_unpublished.cta'),
        },
        terminal_active: {
          title: t('type.terminal_active.title', values),
          body: t('type.terminal_active.body'),
          cta: null,
        },
        photo_rejected: {
          title: t('type.photo_rejected.title', values),
          body: t('type.photo_rejected.body'),
          cta: t('type.photo_rejected.cta'),
        },
        logo_approved: {
          title: t('type.logo_approved.title'),
          body: t('type.logo_approved.body'),
          cta: null,
        },
      };
      return texts[n.type];
    },
    [t],
  );
}
