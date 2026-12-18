import { InboxOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './data.module.css';

interface Props {
  /** One short sentence: what is missing. */
  title?: ReactNode;
  /** What to do about it. */
  description?: ReactNode;
  icon?: ReactNode;
  /** The one action that fills the list, e.g. «Добавить филиал». */
  action?: ReactNode;
  /** Inside a table: less padding, smaller icon. */
  compact?: boolean;
}

/** Nothing to show yet — said plainly, with the next step when there is one. */
export function EmptyState({ title, description, icon, action, compact }: Props) {
  const { t } = useTranslation('ui');
  return (
    <div className={compact ? `${styles.empty} ${styles.emptyCompact}` : styles.empty}>
      <span className={styles.emptyIcon} aria-hidden>
        {icon ?? <InboxOutlined />}
      </span>
      <div className={styles.emptyTitle}>{title ?? t('state.empty')}</div>
      {description && <div className={styles.emptyText}>{description}</div>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}
