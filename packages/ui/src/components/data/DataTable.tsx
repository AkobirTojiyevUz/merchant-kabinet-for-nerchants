import { Checkbox, Grid, Pagination, Spin, Table, type TableProps } from 'antd';
import { useState, type Key, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LIST_PAGINATION, TABLE_SCROLL, TABLE_STICKY } from '../../lib/table';
import styles from './DataTable.module.css';
import { EmptyState } from './EmptyState';

type RowKeyOf<T> = keyof T & string;

interface Props<T> {
  rowKey: RowKeyOf<T> | ((row: T) => Key);
  columns: NonNullable<TableProps<T>['columns']>;
  rows: readonly T[] | undefined;
  loading?: boolean;
  /** Card heading with optional actions, above the toolbar. */
  title?: ReactNode;
  titleExtra?: ReactNode;
  /** Status tabs and filters, inside the card above the rows. */
  toolbar?: ReactNode;
  /** Shown when there are no rows: a short sentence or a full `EmptyState`. */
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  rowSelection?: TableProps<T>['rowSelection'];
  /** `false` turns paging off; server-paged lists pass their own config. */
  pagination?: TableProps<T>['pagination'];
  /** Below `md` each row renders as a block instead of a table row. */
  renderMobile?: (row: T) => ReactNode;
  /** Minimum table width before it scrolls sideways. */
  scrollX?: number;
  size?: TableProps<T>['size'];
  /** Keeps the header under the app header while the page scrolls; on by default. */
  sticky?: boolean;
  onChange?: TableProps<T>['onChange'];
}

const keyOf = <T,>(rowKey: Props<T>['rowKey'], row: T): Key =>
  typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as Key);

/**
 * A list page's data card (Polaris index-table pattern): heading, tabs and filters, then the rows —
 * a sticky-header table on wide screens, stacked blocks on a phone — and the pager, all in one card.
 */
export function DataTable<T extends object>({
  rowKey,
  columns,
  rows,
  loading,
  title,
  titleExtra,
  toolbar,
  empty,
  onRowClick,
  rowSelection,
  pagination = LIST_PAGINATION,
  renderMobile,
  scrollX,
  size,
  sticky = true,
  onChange,
}: Props<T>) {
  const screens = Grid.useBreakpoint();
  const mobile = !!renderMobile && !screens.md;
  const emptyNode = typeof empty === 'string' || !empty ? <EmptyState title={empty} compact /> : empty;

  return (
    <section className={onRowClick ? `${styles.root} ${styles.clickable}` : styles.root}>
      {(title || titleExtra || toolbar) && (
        <div className={styles.head}>
          {(title || titleExtra) && (
            <div className={styles.title}>
              {title && <h2 className={styles.titleText}>{title}</h2>}
              {titleExtra && <div className={styles.titleExtra}>{titleExtra}</div>}
            </div>
          )}
          {toolbar}
        </div>
      )}

      {mobile ? (
        <MobileList
          rows={rows}
          loading={loading}
          empty={emptyNode}
          rowKey={rowKey}
          render={renderMobile}
          onRowClick={onRowClick}
          pagination={pagination}
          rowSelection={rowSelection}
        />
      ) : (
        <Table<T>
          rowKey={rowKey}
          columns={columns}
          dataSource={rows}
          loading={loading}
          size={size}
          sticky={sticky ? TABLE_STICKY : undefined}
          scroll={scrollX ? { x: scrollX } : TABLE_SCROLL}
          pagination={pagination}
          rowSelection={rowSelection}
          // while the first page loads, the spinner sits on a blank area rather than on «nothing found»
          locale={{ emptyText: loading ? <div className={styles.loading} /> : emptyNode }}
          onChange={onChange}
          onRow={onRowClick ? (row) => ({ onClick: () => onRowClick(row) }) : undefined}
        />
      )}
    </section>
  );
}

function MobileList<T extends object>({
  rows,
  loading,
  empty,
  rowKey,
  render,
  onRowClick,
  pagination,
  rowSelection,
}: {
  rows: readonly T[] | undefined;
  loading?: boolean;
  empty: ReactNode;
  rowKey: Props<T>['rowKey'];
  render: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  pagination: TableProps<T>['pagination'];
  rowSelection?: TableProps<T>['rowSelection'];
}) {
  const { t } = useTranslation('ui');
  const [localPage, setLocalPage] = useState(1);
  const all = rows ?? [];
  const config = pagination || undefined;
  const pageSize = config?.pageSize ?? LIST_PAGINATION.pageSize;
  // server-paged lists control the page themselves; client lists page here
  const server = config?.total !== undefined;
  const page = server ? (config?.current ?? 1) : localPage;
  const shown = server || !pagination ? all : all.slice((page - 1) * pageSize, page * pageSize);
  const total = server ? config.total! : all.length;

  if (loading && !all.length)
    return (
      <div className={styles.loading}>
        <Spin />
      </div>
    );
  if (!all.length) return <>{empty}</>;

  // the same selection contract as the table: keys, rows and per-row checkbox props
  const selected = new Set(rowSelection?.selectedRowKeys);
  const selectable = rowSelection
    ? all.filter((row) => !rowSelection.getCheckboxProps?.(row).disabled).map((row) => keyOf(rowKey, row))
    : [];
  const select = (keys: Key[], type: 'single' | 'all') =>
    rowSelection?.onChange?.(
      keys,
      all.filter((row) => keys.includes(keyOf(rowKey, row))),
      { type },
    );
  const chosen = selectable.filter((key) => selected.has(key)).length;

  return (
    <>
      {rowSelection && (
        <div className={styles.selectAll}>
          <Checkbox
            checked={!!chosen && chosen === selectable.length}
            indeterminate={!!chosen && chosen < selectable.length}
            disabled={!selectable.length}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...new Set([...selected, ...selectable])]
                  : [...selected].filter((key) => !selectable.includes(key)),
                'all',
              )
            }
          >
            {t('actions.selectAll')}
          </Checkbox>
        </div>
      )}
      <ul className={styles.list}>
        {shown.map((row) => (
          <li key={keyOf(rowKey, row)} className={styles.item}>
            {rowSelection ? (
              <label className={styles.itemSelect}>
                <Checkbox
                  checked={selected.has(keyOf(rowKey, row))}
                  disabled={rowSelection.getCheckboxProps?.(row).disabled}
                  onChange={(e) => {
                    const key = keyOf(rowKey, row);
                    select(
                      e.target.checked ? [...selected, key] : [...selected].filter((k) => k !== key),
                      'single',
                    );
                  }}
                />
                <div className={styles.itemSelectBody}>{render(row)}</div>
              </label>
            ) : onRowClick ? (
              <div
                role="button"
                tabIndex={0}
                className={styles.itemButton}
                onClick={() => onRowClick(row)}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onRowClick(row);
                  }
                }}
              >
                {render(row)}
              </div>
            ) : (
              <div className={styles.itemStatic}>{render(row)}</div>
            )}
          </li>
        ))}
      </ul>
      {pagination && total > pageSize && (
        <div className={styles.listFooter}>
          <Pagination
            simple
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={(next, size) => (server ? config?.onChange?.(next, size) : setLocalPage(next))}
          />
        </div>
      )}
    </>
  );
}
