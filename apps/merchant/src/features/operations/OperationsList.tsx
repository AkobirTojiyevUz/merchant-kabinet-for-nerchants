import { CellText, DataTable, describeError, EmptyState, Panel } from '@uzcard/ui';
import { Button, Flex, Result, type TableProps } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { Operation, OperationsPage } from './types';
import { useOperationFormat } from './useOperationFormat';

interface Props {
  page: OperationsPage | undefined;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  onPage: (page: number, pageSize: number) => void;
  /** Status tabs and filters, shown inside the card above the rows. */
  toolbar?: ReactNode;
}

function useColumns(): TableProps<Operation>['columns'] {
  const { t } = useTranslation('operations');
  const f = useOperationFormat();
  // the sticky header fixes the table layout: every column but «place» has a planned width
  return [
    { title: t('columns.date'), align: 'center', key: 'at', render: (_, op) => f.when(op), width: 140 },
    {
      title: t('columns.place'),
      key: 'place',
      render: (_, op) => (
        <CellText primary={op.branchLabel ?? '—'} secondary={<span className="mono">{op.tid}</span>} />
      ),
    },
    { title: 'RRN', align: 'center', dataIndex: 'rrn', className: 'mono', responsive: ['lg'], width: 140 },
    {
      title: t('columns.amount'),
      key: 'amount',
      align: 'right',
      width: 160,
      render: (_, op) => <b className="mono">{f.amount(op)}</b>,
    },
    {
      title: t('columns.product'),
      key: 'product',
      width: 200,
      render: (_, op) => <CellText primary={f.product(op)} secondary={f.term(op)} />,
    },
    {
      title: t('columns.status'),
      align: 'center' as const,
      dataIndex: 'status',
      width: 150,
      render: (status: Operation['status']) => <StatusBadge group="operation" value={status} />,
    },
    {
      title: t('columns.card'),
      align: 'center',
      dataIndex: 'card',
      className: 'mono',
      responsive: ['lg'],
      width: 170,
    },
  ];
}

/** Phone row: amount and status on top, when / where and product under it. */
function OperationBlock({ op }: { op: Operation }) {
  const f = useOperationFormat();
  return (
    <Flex vertical gap={6}>
      <Flex justify="space-between" align="start" gap={8}>
        <CellText
          strong
          primary={<span className="mono">{f.amount(op)}</span>}
          secondary={`${f.when(op)} · ${f.place(op)}`}
        />
        <StatusBadge group="operation" value={op.status} />
      </Flex>
      <CellText
        primary={f.productTerm(op)}
        secondary={<span className="mono">{`${op.card} · RRN ${op.rrn}`}</span>}
      />
    </Flex>
  );
}

/** Operations as a sticky-header table on desktop and as stacked rows on phones, in one card. */
export function OperationsList({ page, loading, error, onRetry, onPage, toolbar }: Props) {
  const { t } = useTranslation(['operations', 'ui']);
  const columns = useColumns();

  if (error && !page) {
    return (
      <Panel>
        {/* the filters stay: another choice may be what brings the list back */}
        {toolbar}
        <Result
          status="warning"
          title={t('ui:state.loadFailed')}
          subTitle={describeError(error)}
          extra={<Button onClick={onRetry}>{t('ui:actions.reload')}</Button>}
        />
      </Panel>
    );
  }

  return (
    <DataTable<Operation>
      rowKey="id"
      columns={columns!}
      rows={page?.items}
      loading={loading}
      toolbar={toolbar}
      empty={<EmptyState title={t('empty')} compact />}
      renderMobile={(op) => <OperationBlock op={op} />}
      pagination={{
        current: page?.page ?? 1,
        pageSize: page?.pageSize ?? 20,
        total: page?.total ?? 0,
        showSizeChanger: true,
        onChange: onPage,
        showTotal: (count: number) => t('ui:pagination.total', { count }),
      }}
    />
  );
}
