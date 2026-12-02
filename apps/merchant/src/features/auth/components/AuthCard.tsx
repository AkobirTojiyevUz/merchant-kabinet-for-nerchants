import { ArrowLeftOutlined } from '@ant-design/icons';
import { Card, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import styles from './AuthCard.module.css';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shows «Назад ко входу» above the title. */
  backToLogin?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}

/** Narrow centred card used by every sign-in screen. */
export function AuthCard({ title, subtitle, backToLogin, footer, children }: Props) {
  const { t } = useTranslation('auth');

  return (
    <div className={styles.wrap}>
      <Card className={styles.card}>
        {backToLogin && (
          <Link to="/login" className={styles.back}>
            <ArrowLeftOutlined /> {t('backToLogin')}
          </Link>
        )}
        <Typography.Title level={3} className={styles.title}>
          {title}
        </Typography.Title>
        {subtitle && <Typography.Paragraph type="secondary">{subtitle}</Typography.Paragraph>}
        {children}
      </Card>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
