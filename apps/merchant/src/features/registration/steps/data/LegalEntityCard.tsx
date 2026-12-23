import { formatInn, Pill } from '@uzcard/ui';
import { Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { taxIdTypeOf } from '@/shared/taxId';
import type { RegistrationSession } from '../../types';
import styles from '../../registration.module.css';

/** Who the key belongs to. A sole proprietor is their own head, so the name is not repeated. */
export function LegalEntityCard({ session, badge }: { session: RegistrationSession; badge: string }) {
  const { t } = useTranslation(['registration', 'common']);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const taxId = t('common:inn', { context, inn: formatInn(session.inn) });

  return (
    <Card>
      <Flex justify="space-between" align="center" gap={12}>
        <div>
          <span className={styles.hint}>{t('data.orgCaption', { context })}</span>
          <Typography.Title level={4} style={{ margin: '2px 0' }}>
            {session.legalName}
          </Typography.Title>
          <span className="muted">{context === 'PINFL' ? taxId : `${taxId} · ${session.head}`}</span>
        </div>
        <Pill tone="success">{badge}</Pill>
      </Flex>
    </Card>
  );
}
