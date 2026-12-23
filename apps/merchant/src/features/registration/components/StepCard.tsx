import { CheckCircleFilled } from '@ant-design/icons';
import { Pill, type Tone } from '@uzcard/ui';
import { Card, Flex, Spin, Typography } from 'antd';
import type { ReactNode } from 'react';
import styles from '../registration.module.css';

export interface ProgressRow {
  key: string;
  label: ReactNode;
  state: ReactNode;
  tone: Tone;
  busy?: boolean;
}

/** Progress lines like «Вход по ЭЦП — Готово», «Терминалы — Запрашиваем…». */
export function ProgressRows({ rows }: { rows: ProgressRow[] }) {
  return (
    <div>
      {rows.map((row) => (
        <div key={row.key} className={styles.row}>
          <Flex gap={8} align="center">
            {row.busy ? (
              <Spin size="small" />
            ) : (
              row.tone === 'success' && <CheckCircleFilled className={styles.ok} />
            )}
            {row.label}
          </Flex>
          <Pill tone={row.tone}>{row.state}</Pill>
        </div>
      ))}
    </div>
  );
}

interface Props {
  /** A status mark over the title, coloured by its tone. */
  icon?: ReactNode;
  caption?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

/** The one card of a non-form registration step, everything on its middle axis. */
export function StepCard({ icon, caption, title, text, children, actions }: Props) {
  return (
    <Card className={styles.narrow}>
      <Flex vertical gap={20}>
        <div className={styles.stepHead}>
          {icon && <span className={styles.stepIcon}>{icon}</span>}
          {caption && <Typography.Text type="secondary">{caption}</Typography.Text>}
          <Typography.Title level={2} className={styles.stepTitle}>
            {title}
          </Typography.Title>
          {text && <p className={styles.stepText}>{text}</p>}
        </div>
        {children}
        {actions && (
          <Flex gap={8} wrap justify="center" className={styles.stepActions}>
            {actions}
          </Flex>
        )}
      </Flex>
    </Card>
  );
}
