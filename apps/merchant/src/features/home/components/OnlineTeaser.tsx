import { BarChartOutlined, PrinterOutlined } from '@ant-design/icons';
import { GoArrow, goArrowMotion, hueStyle } from '@uzcard/ui';
import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath, canOpen } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import styles from '../Home.module.css';

const LINKS = [
  { key: 'analytics', icon: <BarChartOutlined />, hue: 'blue' },
  { key: 'merchandising', icon: <PrinterOutlined />, hue: 'amber' },
] as const;

/** «Управляйте бизнесом онлайн»: analytics and print materials, from the home page. */
export function OnlineTeaser() {
  const { t } = useTranslation('home');
  const navigate = useNavigate();
  const { access } = useSession();

  return (
    <section className={styles.teaser}>
      <Flex vertical gap={20}>
        <div>
          <h2 className={styles.teaserTitle}>{t('teaser.title')}</h2>
          <p className={styles.teaserText}>{t('teaser.text')}</p>
        </div>
        <div className={styles.teaserLinks}>
          {LINKS.filter(({ key }) => canOpen(key, access)).map(({ key, icon, hue }) => (
            <button
              key={key}
              type="button"
              className={styles.teaserLink}
              onClick={() => void navigate(cabinetPath(key))}
              {...goArrowMotion}
            >
              <span className={styles.teaserIcon} style={hueStyle(hue)} aria-hidden>
                {icon}
              </span>
              <span className={styles.teaserLinkBody}>
                <b>{t(`teaser.${key}.title`)}</b>
                <span className={styles.teaserLinkText}>{t(`teaser.${key}.text`)}</span>
              </span>
              <GoArrow />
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
