import type { ReactNode } from 'react';
import styles from './data.module.css';

export interface ViewTab<K extends string> {
  key: K;
  label: ReactNode;
  count?: number;
}

interface Props<K extends string> {
  tabs: ViewTab<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Names the tab list for screen readers. */
  label?: string;
}

/** Saved views of a list (Все · Активные · Ошибки …) with their counts, at the top of a data card. */
export function ViewTabs<K extends string>({ tabs, value, onChange, label }: Props<K>) {
  return (
    <div className={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => onChange(tab.key)}
          >
            {tab.label}
            {tab.count !== undefined && <span className={styles.tabCount}>{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
