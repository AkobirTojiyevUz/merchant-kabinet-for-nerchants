import { Card, Empty } from 'antd';
import { EventTimeline } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import type { MerchantEvent, MerchantWithCategory } from '../types';

export function JournalTab({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation('merchants');

  const text = (event: MerchantEvent) =>
    event.kind === 'owner_login' && event.params?.twoFactor === 'true'
      ? t('detail.journal.owner_login_2fa')
      : t(`detail.journal.${event.kind}`, {
          by: '',
          name: '',
          branch: '',
          terminals: '',
          tids: '',
          ...event.params,
        });

  return (
    <Card>
      {merchant.events.length ? (
        <EventTimeline
          events={merchant.events.map((event) => ({ key: event.id, at: event.at, text: text(event) }))}
        />
      ) : (
        <Empty />
      )}
    </Card>
  );
}
