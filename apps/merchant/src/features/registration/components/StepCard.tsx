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
  icon?: ReactNode;
  caption?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

/** Single centred card used by every non-form registration step. */
export function StepCard({ icon, caption, title, text, children, actions }: Props) {
  return (
    <Card className={styles.narrow}>
      <Flex vertical gap={16}>
        {icon}
        <div>
          {caption && <Typography.Text type="secondary">{caption}</Typography.Text>}
          <Typography.Title level={2} style={{ margin: '4px 0 8px' }}>
            {title}
          </Typography.Title>
          {text && (
            <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
              {text}
            </Typography.Paragraph>
          )}
        </div>
        {children}
        {actions && (
          <Flex gap={8} wrap>
            {actions}
          </Flex>
        )}
      </Flex>
    </Card>
  );
}
