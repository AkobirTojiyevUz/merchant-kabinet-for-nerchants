import {
  ApartmentOutlined,
  BarChartOutlined,
  CreditCardOutlined,
  RiseOutlined,
  LineChartOutlined,
} from '@ant-design/icons';
import { hueStyle } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import styles from './Showcase.module.css';

const ITEMS = [
  { key: 'analytics', icon: <LineChartOutlined />, hue: 'blue' },
  { key: 'sales', icon: <BarChartOutlined />, hue: 'green' },
  { key: 'bnpl', icon: <CreditCardOutlined />, hue: 'amber' },
  { key: 'network', icon: <ApartmentOutlined />, hue: 'rose' },
  { key: 'loyalty', icon: <RiseOutlined />, hue: 'teal' },
] as const;

/** «Всё для роста — в одном кабинете»: what the cabinet gives; white text, sits on a brand surface. */
export function Showcase() {
  const { t } = useTranslation('registration');
  return (
    <div className={styles.root}>
      <h2 className={styles.title}>{t('landing.showcase.title')}</h2>
      <ul className={styles.list}>
        {ITEMS.map(({ key, icon, hue }) => (
          <li key={key} className={styles.item}>
            <span className={styles.icon} style={hueStyle(hue)} aria-hidden>
              {icon}
            </span>
            <div>
              <div className={styles.name}>{t(`landing.showcase.${key}.title`)}</div>
              <div className={styles.text}>{t(`landing.showcase.${key}.text`)}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
