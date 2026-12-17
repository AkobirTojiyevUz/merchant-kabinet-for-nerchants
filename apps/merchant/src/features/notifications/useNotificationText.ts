import { formatDate, type Tone } from '@uzcard/ui';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { OFFER_DOCUMENTS, type OfferDocument } from '@/shared/types/domain';
import type { MerchantNotification, NotificationType } from '@/shared/types/entities';

export const NOTIFICATION_TONE: Record<NotificationType, Tone> = {
  terminal_active: 'success',
  terminal_error: 'error',
  new_terminals: 'info',
  photo_rejected: 'danger',
  branch_unpublished: 'warning',
  first_login_branch: 'info',
  offer_new_version: 'warning',
  offer_reminder: 'warning',
  merchant_blocked: 'danger',
  logo_approved: 'success',
};

/** Tone of any type, including ones this build does not know yet. */
export const notificationTone = (type: string): Tone => NOTIFICATION_TONE[type as NotificationType] ?? 'info';

const isDocument = (value: string | undefined): value is OfferDocument =>
  OFFER_DOCUMENTS.includes(value as OfferDocument);

/** Offer notices share their body and action; only the title differs. */
type OfferNotice = 'offer_new_version' | 'offer_reminder';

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
      const { document } = n.params;
      const values = {
        tid: n.params.tid ?? '',
        version: n.params.version ?? '',
        branch: n.params.branch ?? '',
        reason: n.params.reason ? `: ${n.params.reason}` : '',
        count: Number(n.params.count ?? 0),
        date: n.params.deadline ? formatDate(n.params.deadline) : '',
        document: isDocument(document) ? t(`common:offerDocument.${document}`) : (document ?? ''),
      };
      const plain = (type: Exclude<NotificationType, OfferNotice>, cta: boolean) => ({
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
        case 'merchant_blocked':
          return plain(n.type, false);
        case 'offer_new_version':
        case 'offer_reminder':
          // `state` and `deadline` come only while the version still waits for a signature.
          return {
            title: t(`type.${n.type}.title`, values),
            body:
              n.params.state === 'expired'
                ? t('type.offer.bodyExpired')
                : values.date
                  ? t('type.offer.body', values)
                  : t('type.offer.bodyNoDate'),
            cta: t('type.offer.cta'),
          };
        default:
          // A type added on the server before this build knows it: say something useful, never break the page.
          return { title: t('type.unknown.title'), body: t('type.unknown.body'), cta: t('type.unknown.cta') };
      }
    },
    [t],
  );
}
