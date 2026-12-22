import {
  CheckCircleOutlined,
  EnvironmentOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
} from '@ant-design/icons';
import { Pill } from '@uzcard/ui';
import { Button, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCallbackModal } from '../components/CallbackModal';
import { Showcase } from '../components/Showcase';
import styles from '../registration.module.css';

const BENEFITS = [
  { key: 'eds', icon: <SafetyCertificateOutlined /> },
  { key: 'terminals', icon: <ShopOutlined /> },
  { key: 'app', icon: <EnvironmentOutlined /> },
] as const;

export function LandingPage() {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <div className={`${styles.grid} ${styles.landing}`}>
      <div>
        <Pill tone="info">{t('landing.badge')}</Pill>
        <Typography.Title level={1} className={styles.hero}>
          {t('landing.title')}
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ fontSize: 16 }}>
          {t('landing.text')}
        </Typography.Paragraph>
        <Flex gap={12} wrap className={styles.landingActions}>
          <Button type="primary" size="large" onClick={() => void navigate('/register')}>
            {t('landing.connect')}
          </Button>
          <Button size="large" onClick={openCallback}>
            {t('landing.callback')}
          </Button>
        </Flex>
        <div className={styles.benefits}>
          {BENEFITS.map(({ key, icon }) => (
            <Flex key={key} gap={12} align="flex-start">
              <span className={styles.benefitIcon} aria-hidden>
                {icon}
              </span>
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
      <div className={styles.showcase}>
        <Showcase />
      </div>
      {callbackModal}
    </div>
  );
}
