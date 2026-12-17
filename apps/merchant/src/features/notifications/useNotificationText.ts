import { formatDate, type Tone } from '@uzcard/ui';
import dayjs from 'dayjs';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { OfferDocument } from '@/shared/types/domain';
import type { MerchantNotification, NotificationType } from '@/shared/types/entities';

export const NOTIFICATION_TONE: Record<NotificationType, Tone> = {
  terminal_error: 'error',
  offer_new_version: 'warning',
  new_terminals: 'info',
  branch_unpublished: 'warning',
  terminal_active: 'success',
  photo_rejected: 'danger',
  logo_approved: 'success',
  first_login_branch: 'info',
};

/** Tone of any type, including ones this build does not know yet. */
export const notificationTone = (type: string): Tone => NOTIFICATION_TONE[type as NotificationType] ?? 'info';

const DOCUMENTS: Record<string, OfferDocument> = {
  platform: 'platform',
  bnpl: 'bnpl',
  uzcard: 'bnpl',
  islamic: 'islamic',
};

/** `deadline` is meant to be an ISO date; anything else is not shown as one. */
const asDate = (value: string | undefined) => (value && dayjs(value).isValid() ? formatDate(value) : '');

interface NotificationText {
  title: string;
  body: string;
  cta: string | null;
}

/** Title, description and CTA label of a notification in the current language. */
export function useNotificationText() {
  const { t } = useTranslation(['notifications', 'common']);

  return useCallback(
    (n: MerchantNotification): NotificationText => {
      const document = DOCUMENTS[(n.params.document ?? 'platform').toLowerCase()];
      const values = {
        tid: n.params.tid ?? '',
        version: n.params.version ?? '',
        branch: n.params.branch ?? '',
        reason: n.params.reason ? `: ${n.params.reason}` : '',
        count: Number(n.params.count ?? 0),
        date: asDate(n.params.deadline),
        document: document ? t(`common:offerDocument.${document}`) : (n.params.document ?? ''),
      };
      const plain = (type: NotificationType, cta: boolean) => ({
        title: t(`type.${type}.title`, values),
        body: t(`type.${type}.body`, values),
        cta: cta ? t(`type.${type}.cta` as 'type.terminal_error.cta') : null,
      });

      switch (n.type) {
        case 'terminal_error':
        case 'new_terminals':
        case 'branch_unpublished':
        case 'photo_rejected':
        case 'first_login_branch':
          return plain(n.type, true);
        case 'terminal_active':
        case 'logo_approved':
          return plain(n.type, false);
        case 'offer_new_version':
          return {
            title: t('type.offer_new_version.title', values),
            body:
              n.params.state === 'expired' || n.params.state === 'overdue'
                ? t('type.offer_new_version.bodyExpired')
                : values.date
                  ? t('type.offer_new_version.body', values)
                  : t('type.offer_new_version.bodyNoDate'),
            cta: t('type.offer_new_version.cta'),
          };
        default:
          // A type added on the server before this build knows it: say something useful, never break the page.
          return { title: t('type.unknown.title'), body: t('type.unknown.body'), cta: t('type.unknown.cta') };
      }
    },
    [t],
  );
}
