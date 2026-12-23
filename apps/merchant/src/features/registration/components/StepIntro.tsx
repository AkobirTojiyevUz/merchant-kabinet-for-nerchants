import { Typography } from 'antd';
import type { ReactNode } from 'react';
import styles from '../registration.module.css';

/** Heading of a registration step: centred over the columns below it. */
export function StepIntro({ title, text }: { title: ReactNode; text?: ReactNode }) {
  return (
    <div className={styles.intro}>
      <Typography.Title level={2} className={styles.introTitle}>
        {title}
      </Typography.Title>
      {text && <p className={styles.introText}>{text}</p>}
    </div>
  );
}
