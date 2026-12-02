import { MoreOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Table, Typography, type TableProps } from 'antd';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerminalColumns } from '@/features/terminals/components/columns';
import { ProductActions } from '@/features/terminals/components/ProductActions';
import { ReviewModal } from '@/features/terminals/components/ReviewModal';
import { TerminalDrawer } from '@/features/terminals/components/TerminalDrawer';
import { useTerminalRights } from '@/features/terminals/hooks';
import { isMccRejected, productOf, type ProductTotals } from '@/features/terminals/status';
import type { BranchOption, ChangeRequest, TerminalRow } from '@/features/terminals/types';
import type { ProductCode } from '@/shared/types/domain';

interface Props {
  product: ProductCode;
  terminals: TerminalRow[];
  branches: BranchOption[];
  totals: ProductTotals;
  extra?: ReactNode;
}

/** «Терминалы с продуктом»: per-terminal status and the connect / disable / retry action. */
export function ProductTerminals({ product, terminals, branches, totals, extra }: Props) {
  const { t } = useTranslation(['products', 'terminals']);
  const rights = useTerminalRights();
  const [tid, setTid] = useState<string | null>(null);
  const [review, setReview] = useState<ChangeRequest | null>(null);
  const open = useCallback((id: string) => setTid(id), []);
  const columns = useTerminalColumns(open);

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
      <Table<TerminalRow>
        rowKey="tid"
        columns={tableColumns}
        dataSource={terminals}
        pagination={false}
        scroll={{ x: 820 }}
      />
      <Typography.Paragraph type="secondary" style={{ padding: '12px 16px', margin: 0, fontSize: 12 }}>
        {t('table.footer')}
      </Typography.Paragraph>
      <TerminalDrawer tid={tid} branches={branches} onClose={() => setTid(null)} />
      <ReviewModal request={review} onClose={() => setReview(null)} />
    </Card>
  );
}
