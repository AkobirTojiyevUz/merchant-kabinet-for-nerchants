import { Alert, Button } from 'antd';
import dayjs from 'dayjs';
import { formatDate } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { cabinetPath, type SectionKey } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import { openSupportChat } from '@/features/support/events';

const OFFER_PAGES: SectionKey[] = ['home', 'terminals', 'products', 'documents'];

/**
 * One banner at a time, by priority: blocked > offer deadline > offer expired.
 * Offer banners are not shown to branch-scoped staff.
 */
export function MerchantBanner() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { merchant, access } = useSession();
  if (!merchant) return null;

  if (merchant.status === 'blocked') {
    return (
      <Alert
        type="error"
        showIcon
        title={t('banner.blockedTitle')}
        description={t('banner.blockedBody', { reason: merchant.block?.reason ?? '' })}
        action={
          <Button size="small" onClick={openSupportChat}>
            {t('banner.blockedCta')}
          </Button>
        }
      />
    );
  }

  const offer = merchant.pendingOffer;
  if (!offer || access.scoped) return null;
  // A signing reminder belongs where the offer matters; an expired offer is shown everywhere.
  if (
    offer.state === 'signing' &&
    !OFFER_PAGES.some((section) => pathname.startsWith(cabinetPath(section)))
  ) {
    return null;
  }

  const document = t(`product.${offer.document === 'platform' ? 'uzcard' : offer.document}`);
  const values = { document, version: offer.version, date: formatDate(offer.deadline) };
  const toDocuments = () => void navigate(cabinetPath('documents'));
  const ownerNote = access.canSign ? '' : ` ${t('banner.ownerSigns')}`;

  if (offer.state === 'signing') {
    return (
      <Alert
        type="warning"
        showIcon
        title={t('banner.deadlineTitle', values)}
        description={
          t('banner.deadlineBody', { days: Math.max(0, dayjs(offer.deadline).diff(dayjs(), 'day')) }) +
          ownerNote
        }
        action={
          access.canSign && (
            <Button type="primary" size="small" onClick={toDocuments}>
              {t('banner.deadlineCta')}
            </Button>
          )
        }
      />
    );
  }

  return (
    <Alert
      type="info"
      showIcon
      title={t('banner.expiredTitle', values)}
      description={t('banner.expiredBody') + ownerNote}
      action={
        access.canSign && (
          <Button type="primary" size="small" onClick={toDocuments}>
            {t('banner.expiredCta')}
          </Button>
        )
      }
    />
  );
}
