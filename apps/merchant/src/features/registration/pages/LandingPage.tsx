import {
  ApartmentOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  CreditCardOutlined,
  EnvironmentOutlined,
  GiftOutlined,
  LineChartOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { Pill } from '@uzcard/ui';
import { Button, Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCallbackModal } from '../components/CallbackModal';
import styles from '../registration.module.css';

const BENEFITS = [
  { key: 'eds', icon: <SafetyCertificateOutlined /> },
  { key: 'terminals', icon: <ShopOutlined /> },
  { key: 'app', icon: <EnvironmentOutlined /> },
] as const;

const SHOWCASE = [
  { key: 'analytics', icon: <LineChartOutlined /> },
  { key: 'sales', icon: <BarChartOutlined /> },
  { key: 'bnpl', icon: <CreditCardOutlined /> },
  { key: 'network', icon: <ApartmentOutlined /> },
  { key: 'loyalty', icon: <GiftOutlined /> },
] as const;

/** «Всё для роста — в одном кабинете»: what the cabinet gives besides installments. */
function Showcase() {
  const { t } = useTranslation('registration');
  return (
    <Card className={styles.showcase} styles={{ body: { padding: 24 } }}>
      <Typography.Text strong style={{ fontSize: 16 }}>
        {t('landing.showcase.title')}
      </Typography.Text>
      <Flex vertical gap={14} style={{ marginTop: 16 }}>
        {SHOWCASE.map(({ key, icon }) => (
          <Flex key={key} gap={12} align="flex-start">
            <span className={styles.showcaseIcon} aria-hidden>
              {icon}
            </span>
            <div>
              <Typography.Text strong>{t(`landing.showcase.${key}.title`)}</Typography.Text>
              <div className={styles.hint}>{t(`landing.showcase.${key}.text`)}</div>
            </div>
          </Flex>
        ))}
      </Flex>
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
      <Showcase />
      {callbackModal}
    </div>
  );
}
