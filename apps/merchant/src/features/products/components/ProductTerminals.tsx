import { MoreOutlined } from '@ant-design/icons';
import { Caption, DataTable } from '@uzcard/ui';
import { Button, Dropdown, Flex, Typography, type TableProps } from 'antd';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerminalColumns } from '@/features/terminals/components/columns';
import { ProductActions } from '@/features/terminals/components/ProductActions';
import { ProductStatus } from '@/features/terminals/components/ProductStatus';
import { ReviewModal } from '@/features/terminals/components/ReviewModal';
import { TerminalDrawer } from '@/features/terminals/components/TerminalDrawer';
import { useTerminalRights } from '@/features/terminals/hooks';
import {
  canConnect,
  isMccRejected,
  productOf,
  statesKnown,
  type ProductTotals,
} from '@/features/terminals/status';
import type { BranchOption, ChangeAction, ChangeRequest, TerminalRow } from '@/features/terminals/types';
import type { ProductCode } from '@/shared/types/domain';
import styles from '../products.module.css';

interface Props {
  product: ProductCode;
  terminals: TerminalRow[];
  branches: BranchOption[];
  totals: ProductTotals;
  extra?: ReactNode;
}

/** «Терминалы с продуктом»: per-terminal status, row actions and bulk connect / disable of the selection. */
export function ProductTerminals({ product, terminals, branches, totals, extra }: Props) {
  const { t } = useTranslation(['products', 'terminals']);
  const rights = useTerminalRights();
  const [tid, setTid] = useState<string | null>(null);
  const [review, setReview] = useState<ChangeRequest | null>(null);
  const open = useCallback((id: string) => setTid(id), []);
  const columns = useTerminalColumns(open);
  const [selected, setSelected] = useState<string[]>([]);
  const picked = terminals.filter((x) => selected.includes(x.tid));
  const connectable = picked.filter((x) => canConnect(x, product)).length;
  const canDisable = picked.filter((x) => {
    const status = productOf(x, product)?.status;
    return !!status && status !== 'rejected';
  }).length;
  const bulk = (action: ChangeAction) => setReview({ action, product, tids: selected });

  // the sticky header fixes the table layout: the product column takes what the others leave
  const tableColumns: TableProps<TerminalRow>['columns'] = [
    { ...columns.terminal, width: '30%' },
    { ...columns.branch, width: '26%' },
    columns.product(product, product === 'islamic' ? t('table.conditionsCol') : undefined),
    {
      key: 'action',
      align: 'right',
      width: 160,
      className: 'uz-cell--actions',
      render: (_, row) => <div onClick={(e) => e.stopPropagation()}>{rowAction(row)}</div>,
    },
  ];

  const rowAction = (row: TerminalRow) => {
    const state = productOf(row, product);
    if (!statesKnown(row)) return null;
    if (!state || state.status === 'error') {
      return <ProductActions terminal={row} product={product} onReview={setReview} />;
    }
    const items = [
      ...(product === 'islamic' ? [{ key: 'conditions', label: t('table.conditionsOpen') }] : []),
      ...(rights.change && !isMccRejected(row)
        ? [{ key: 'disable', label: t('terminals:drawer.disable'), danger: true }]
        : []),
    ];
    if (!items.length) return null;
    return (
      <Dropdown
        trigger={['click']}
        menu={{
          items,
          onClick: ({ key }) =>
            key === 'conditions' ? open(row.tid) : setReview({ action: 'disable', product, tids: [row.tid] }),
        }}
      >
        <Button type="text" icon={<MoreOutlined />} aria-label={t('table.actions')} />
      </Dropdown>
    );
  };

  const toolbar = (
    <div className={styles.terminalsToolbar}>
      <Caption>
        {t('table.summary', {
          active: totals.active,
          error: totals.error,
          rejected: totals.rejected,
          total: totals.total,
        })}
      </Caption>
      {rights.change && (
        <Flex gap={8} align="center" wrap>
          <Typography.Text strong style={{ flex: 1, minWidth: 200 }}>
            {selected.length ? t('select.count', { count: selected.length }) : t('select.hint')}
          </Typography.Text>
          <Button type="primary" disabled={!connectable} onClick={() => bulk('connect')}>
            {t('select.activate')}
            {connectable ? ` · ${connectable}` : ''}
          </Button>
          <Button danger disabled={!canDisable} onClick={() => bulk('disable')}>
            {t('select.disable')}
            {canDisable ? ` · ${canDisable}` : ''}
          </Button>
          {!!selected.length && (
            <Button type="link" onClick={() => setSelected([])}>
              {t('select.clear')}
            </Button>
          )}
        </Flex>
      )}
    </div>
  );

  return (
    <Flex vertical gap={8}>
      <DataTable<TerminalRow>
        rowKey="tid"
        title={t('table.title')}
        titleExtra={extra}
        toolbar={toolbar}
        rowSelection={
          rights.change
            ? {
                selectedRowKeys: selected,
                onChange: (keys) => setSelected(keys as string[]),
                getCheckboxProps: (row) => ({ 'aria-label': t('select.row', { tid: row.tid }) }),
              }
            : undefined
        }
        columns={tableColumns}
        rows={terminals}
        onRowClick={(row) => open(row.tid)}
        renderMobile={(row) => (
          <Flex vertical gap={8}>
            {columns.terminal.render(null, row)}
            <Flex justify="space-between" align="center" gap={8} wrap>
              <ProductStatus terminal={row} product={product} />
              <div onClick={(e) => e.stopPropagation()}>{rowAction(row)}</div>
            </Flex>
          </Flex>
        )}
      />
      <Caption>{t('table.footer')}</Caption>
      <TerminalDrawer tid={tid} branches={branches} onClose={() => setTid(null)} />
      <ReviewModal
        request={review}
        onClose={() => {
          if (review && review.tids.length > 1) setSelected([]);
          setReview(null);
        }}
      />
    </Flex>
  );
}
