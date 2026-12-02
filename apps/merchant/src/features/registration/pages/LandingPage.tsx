import {
  CheckCircleOutlined,
  EnvironmentOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatMoney, Pill } from '@uzcard/ui';
import { Button, Card, Flex, InputNumber, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { registrationQueries } from '../api';
import { useCallbackModal } from '../components/CallbackModal';
import styles from '../registration.module.css';

const BENEFITS = [
  { key: 'eds', icon: <SafetyCertificateOutlined /> },
  { key: 'terminals', icon: <ShopOutlined /> },
  { key: 'app', icon: <EnvironmentOutlined /> },
] as const;

function Calculator() {
  const { t } = useTranslation(['registration', 'common']);
  const { data: tariff } = useQuery(registrationQueries.tariff());
  const [amount, setAmount] = useState<number | null>(5_000_000);
  const currency = t('common:currency');

  const rows = tariff && [
    { key: 'rate', label: t('calc.rate'), value: t('facts.rateValue', { rate: tariff.ratePercent }) },
    {
      key: 'payout',
      label: t('calc.payout'),
      value: formatMoney((amount ?? 0) * (1 - tariff.ratePercent / 100), currency),
      strong: true,
    },
    { key: 'when', label: t('calc.when'), value: t('calc.whenValue') },
    { key: 'buyer', label: t('calc.buyer'), value: t('calc.buyerValue', { months: tariff.freeMonths }) },
  ];

  return (
    <Card title={t('calc.title')}>
      <label className="muted" htmlFor="calc-amount" style={{ fontSize: 13, fontWeight: 600 }}>
        {t('calc.amount', { currency })}
      </label>
      <InputNumber<number>
        id="calc-amount"
        min={0}
        step={100_000}
        value={amount}
        onChange={setAmount}
        formatter={(v) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
        parser={(v) => Number((v ?? '').replace(/\D/g, ''))}
        style={{ width: '100%', margin: '6px 0 8px' }}
      />
      {rows ? (
        rows.map((row) => (
          <div key={row.key} className={styles.row}>
            <span className="muted">{row.label}</span>
            <span className={styles.rowValue} style={row.strong ? { fontSize: 20 } : undefined}>
              {row.value}
            </span>
          </div>
        ))
      ) : (
        <Skeleton active paragraph={{ rows: 3 }} title={false} />
      )}
    </Card>
  );
}

export function LandingPage() {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <div className={styles.grid} style={{ alignItems: 'center', minHeight: '60vh' }}>
      <div>
        <Pill tone="info">{t('landing.badge')}</Pill>
        <Typography.Title level={1} className={styles.hero}>
          {t('landing.title')}
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ fontSize: 16 }}>
          {t('landing.text')}
        </Typography.Paragraph>
        <Flex gap={8} wrap style={{ margin: '24px 0 32px' }}>
          <Button type="primary" size="large" onClick={() => void navigate('/register')}>
            {t('landing.connect')}
          </Button>
          <Button size="large" onClick={openCallback}>
            {t('landing.callback')}
          </Button>
        </Flex>
        <div className={styles.tiles}>
          {BENEFITS.map(({ key, icon }) => (
            <Flex key={key} gap={10} align="flex-start">
              <span style={{ color: 'var(--brand-primary)', fontSize: 18 }}>{icon}</span>
              <div>
                <Typography.Text strong>{t(`landing.benefits.${key}.title`)}</Typography.Text>
                <div className={styles.hint}>{t(`landing.benefits.${key}.text`)}</div>
              </div>
            </Flex>
          ))}
        </div>
        <Flex gap={8} align="center" className={styles.hint} style={{ marginTop: 24 }}>
          <CheckCircleOutlined className={styles.ok} />
          {t('landing.noVisit')}
        </Flex>
      </div>
      <Calculator />
      {callbackModal}
    </div>
  );
}
