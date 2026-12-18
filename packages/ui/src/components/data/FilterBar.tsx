import { SearchOutlined } from '@ant-design/icons';
import { Input } from 'antd';
import type { ReactNode } from 'react';
import styles from './data.module.css';

interface Props {
  /** Search box value; omit both to hide the search. */
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  /** Selects and date pickers after the search. */
  children?: ReactNode;
  /** Right-aligned: export, column settings. */
  end?: ReactNode;
}

/** Search and filters of a list, one row on desktop, one control per row on a phone. */
export function FilterBar({ search, onSearch, searchPlaceholder, children, end }: Props) {
  return (
    <div className={styles.filterBar}>
      {onSearch && (
        <Input
          className={styles.filterSearch}
          prefix={<SearchOutlined className="subtle" />}
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          allowClear
          aria-label={searchPlaceholder}
        />
      )}
      {children}
      {end && <div className={styles.filterEnd}>{end}</div>}
    </div>
  );
}
