import { LIST_PAGINATION, TABLE_SCROLL } from '@uzcard/ui';
import { MoreOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Flex, Table, Typography, type TableProps } from 'antd';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerminalColumns } from '@/features/terminals/components/columns';
import { ProductActions } from '@/features/terminals/components/ProductActions';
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

  const tableColumns: TableProps<TerminalRow>['columns'] = [
    columns.terminal,
    columns.branch,
    columns.product(product, product === 'islamic' ? t('table.conditionsCol') : undefined),
    {
      key: 'action',
      align: 'right',
      width: 150,
      render: (_, row) => {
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
                key === 'conditions'
                  ? open(row.tid)
                  : setReview({ action: 'disable', product, tids: [row.tid] }),
            }}
          >
            <Button type="text" icon={<MoreOutlined />} aria-label={t('table.actions')} />
          </Dropdown>
        );
      },
    },
  ];

  return (
    <Card title={t('table.title')} extra={extra} styles={{ body: { padding: 0 } }}>
      <Typography.Paragraph type="secondary" style={{ padding: '12px 16px 0', margin: 0 }}>
        {t('table.summary', {
          active: totals.active,
          error: totals.error,
          rejected: totals.rejected,
          total: totals.total,
        })}
      </Typography.Paragraph>
      {rights.change && (
        <Flex gap={8} align="center" wrap style={{ padding: '12px 16px 0' }}>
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
      <Table<TerminalRow>
        rowKey="tid"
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
        dataSource={terminals}
        pagination={LIST_PAGINATION}
        scroll={TABLE_SCROLL}
      />
      <Typography.Paragraph type="secondary" style={{ padding: '12px 16px', margin: 0, fontSize: 12 }}>
        {t('table.footer')}
      </Typography.Paragraph>
      <TerminalDrawer tid={tid} branches={branches} onClose={() => setTid(null)} />
      <ReviewModal
        request={review}
        onClose={() => {
          if (review && review.tids.length > 1) setSelected([]);
          setReview(null);
        }}
      />
    </Card>
  );
}
