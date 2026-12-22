import {
  ApartmentOutlined,
  BarChartOutlined,
  CreditCardOutlined,
  GiftOutlined,
  LineChartOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import styles from './Showcase.module.css';

const ITEMS = [
  { key: 'analytics', icon: <LineChartOutlined /> },
  { key: 'sales', icon: <BarChartOutlined /> },
  { key: 'bnpl', icon: <CreditCardOutlined /> },
  { key: 'network', icon: <ApartmentOutlined /> },
  { key: 'loyalty', icon: <GiftOutlined /> },
] as const;

/** «Всё для роста — в одном кабинете»: what the cabinet gives; white text, sits on a brand surface. */
export function Showcase() {
  const { t } = useTranslation('registration');
  return (
    <div className={styles.root}>
      <h2 className={styles.title}>{t('landing.showcase.title')}</h2>
      <ul className={styles.list}>
        {ITEMS.map(({ key, icon }) => (
          <li key={key} className={styles.item}>
            <span className={styles.icon} aria-hidden>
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
