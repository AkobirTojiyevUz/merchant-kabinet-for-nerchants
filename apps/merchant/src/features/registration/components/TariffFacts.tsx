import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { registrationQueries } from '../api';
import styles from '../registration.module.css';

/** Tariff facts from the server — rate, buyer terms, payout. Rendered as tiles or as label/value rows. */
export function TariffFacts({ layout }: { layout: 'tiles' | 'rows' }) {
  const { t } = useTranslation(['registration', 'common']);
  const { data: tariff, error, isFetching, refetch } = useQuery(registrationQueries.tariff());
  if (error && !tariff) {
    return (
      <Alert
        type="warning"
        showIcon
        title={t('facts.failed')}
        action={
          <Button size="small" loading={isFetching} onClick={() => void refetch()}>
            {t('common:eds.retry')}
          </Button>
        }
      />
    );
  }
  if (!tariff) return <Skeleton active paragraph={{ rows: 2 }} title={false} />;

  const facts = [
    { key: 'rate', label: t('facts.rate'), value: t('facts.rateValue', { rate: tariff.ratePercent }) },
    {
      key: 'terms',
      label: t('facts.terms'),
      value: t('facts.termsValue', {
        pos: tariff.terms.pos.join(', '),
        qr: tariff.terms.qr.join(` ${t('facts.and')} `),
      }),
    },
    { key: 'payout', label: t('facts.payout'), value: t('facts.payoutValue') },
  ];

  if (layout === 'tiles') {
    return (
      <div className={styles.tiles}>
        {facts.map((f) => (
          <div key={f.key} className={styles.tile}>
            <span className={styles.tileLabel}>{f.label}</span>
            <span className={styles.tileValue}>{f.value}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {facts.map((f) => (
        <div key={f.key} className={styles.row}>
          <span className="muted">{f.label}</span>
          <span className={styles.rowValue}>{f.value}</span>
        </div>
      ))}
    </div>
  );
}
