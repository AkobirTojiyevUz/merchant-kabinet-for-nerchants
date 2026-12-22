import { BarChartOutlined, PrinterOutlined } from '@ant-design/icons';
import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import styles from '../Home.module.css';

const LINKS = [
  { key: 'analytics', icon: <BarChartOutlined /> },
  { key: 'merchandising', icon: <PrinterOutlined /> },
] as const;

/** «Управляйте бизнесом онлайн»: the way into the loyalty module from the home page. */
export function LoyaltyTeaser() {
  const { t } = useTranslation('home');
  const navigate = useNavigate();

  return (
    <section className={styles.teaser}>
      <Flex vertical gap={20}>
        <div>
          <h2 className={styles.teaserTitle}>{t('teaser.title')}</h2>
          <p className={styles.teaserText}>{t('teaser.text')}</p>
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
                <span className={styles.teaserLinkText}>{t(`teaser.${key}.text`)}</span>
              </span>
            </button>
          ))}
        </div>
        <Button className={styles.teaserCta} onClick={() => void navigate(cabinetPath('analytics'))}>
          {t('teaser.cta')}
        </Button>
      </Flex>
    </section>
  );
}
