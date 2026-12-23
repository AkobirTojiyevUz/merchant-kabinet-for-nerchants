import { CheckOutlined } from '@ant-design/icons';
import { Pill } from '@uzcard/ui';
import { Card } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../registration.module.css';

interface Props {
  /** Place of the section in the form, from 1. */
  number: number;
  title: string;
  text: string;
  /** Required fields of the section still to be filled in. */
  left: number;
  children: ReactNode;
}

/** One numbered part of the registration form with its own state: how many fields are left, or done. */
export function FormSection({ number, title, text, left, children }: Props) {
  const { t } = useTranslation('registration');
  return (
    <Card>
      <div className={styles.sectionHead}>
        <span className={`${styles.sectionNumber} ${left ? '' : styles.sectionDone}`} aria-hidden>
          {left ? number : <CheckOutlined />}
        </span>
        <div className={styles.sectionTitle}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
        <Pill tone={left ? 'warning' : 'success'}>
          {left ? t('data.left', { count: left }) : t('data.filled')}
        </Pill>
      </div>
      {children}
    </Card>
  );
}
