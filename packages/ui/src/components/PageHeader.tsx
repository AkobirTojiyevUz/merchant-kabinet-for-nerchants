import { ArrowLeftOutlined } from '@ant-design/icons';
import { Typography } from 'antd';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './PageHeader.module.css';

interface Props {
  title: ReactNode;
  description?: ReactNode;
  /** Rendered next to the title: status badges, meta text. */
  meta?: ReactNode;
  /** Page actions, right-aligned; the primary one goes last. */
  extra?: ReactNode;
  back?: { to: string; label: ReactNode };
}

/** Page title block: optional back link, title with status, description, actions on the right. */
export function PageHeader({ title, description, meta, extra, back }: Props) {
  return (
    <header className={styles.root}>
      {back && (
        <Link to={back.to} className={styles.back}>
          <ArrowLeftOutlined />
          {back.label}
        </Link>
      )}
      <div className={styles.row}>
        <div className={styles.text}>
          <div className={styles.titleLine}>
            <Typography.Title level={1} className={styles.title}>
              {title}
            </Typography.Title>
            {meta}
          </div>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {extra && <div className={styles.extra}>{extra}</div>}
      </div>
    </header>
  );
}
