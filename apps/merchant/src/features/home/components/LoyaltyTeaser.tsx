import { BarChartOutlined, GiftOutlined, PrinterOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import styles from '../Home.module.css';

const LINKS = [
  { key: 'analytics', icon: <BarChartOutlined /> },
  { key: 'promos', icon: <GiftOutlined /> },
  { key: 'merchandising', icon: <PrinterOutlined /> },
] as const;

/** «Управляйте бизнесом онлайн»: the way into the loyalty module from the home page. */
export function LoyaltyTeaser() {
  const { t } = useTranslation('home');
  const navigate = useNavigate();

  return (
    <Card className={styles.teaser} styles={{ body: { padding: 24 } }}>
      <Flex vertical gap={16}>
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {t('teaser.title')}
          </Typography.Title>
          <Typography.Text type="secondary">{t('teaser.text')}</Typography.Text>
        </div>
        <div className={styles.teaserLinks}>
          {LINKS.map(({ key, icon }) => (
            <button
              key={key}
              type="button"
              className={styles.teaserLink}
              onClick={() => void navigate(cabinetPath(key))}
            >
              <span className={styles.teaserIcon} aria-hidden>
                {icon}
              </span>
              <span>
                <b>{t(`teaser.${key}.title`)}</b>
                <span className="muted" style={{ display: 'block', fontSize: 12 }}>
                  {t(`teaser.${key}.text`)}
                </span>
              </span>
            </button>
          ))}
        </div>
        <Button
          type="primary"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => void navigate(cabinetPath('analytics'))}
        >
          {t('teaser.cta')}
        </Button>
      </Flex>
    </Card>
  );
}
