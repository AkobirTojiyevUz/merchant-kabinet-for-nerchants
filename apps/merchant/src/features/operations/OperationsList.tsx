import {
  Button,
  Card,
  Empty,
  Flex,
  Grid,
  Pagination,
  Result,
  Spin,
  Table,
  Typography,
  type TableProps,
} from 'antd';
import { describeError, TABLE_SCROLL } from '@uzcard/ui';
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
}

function useColumns(): TableProps<Operation>['columns'] {
  const { t } = useTranslation('operations');
  const f = useOperationFormat();
  return [
    { title: t('columns.date'), key: 'at', render: (_, op) => f.when(op), width: 120 },
    {
      title: t('columns.place'),
      key: 'place',
      render: (_, op) => (
        <Flex vertical>
          <span>{op.branchLabel ?? '—'}</span>
          <Typography.Text type="secondary" className="mono" style={{ fontSize: 12 }}>
            {op.tid}
          </Typography.Text>
        </Flex>
      ),
    },
    { title: 'RRN', dataIndex: 'rrn', className: 'mono', responsive: ['lg'] },
    {
      title: t('columns.amount'),
      key: 'amount',
      align: 'right',
      render: (_, op) => <b className="mono">{f.amount(op)}</b>,
    },
    {
      title: t('columns.product'),
      key: 'product',
      render: (_, op) => (
        <Flex vertical>
          <span>{f.product(op)}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {f.term(op)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      render: (status: Operation['status']) => <StatusBadge group="operation" value={status} />,
    },
    { title: t('columns.card'), dataIndex: 'card', className: 'mono', responsive: ['lg'] },
  ];
}

function OperationCard({ op }: { op: Operation }) {
  const f = useOperationFormat();
  return (
    <Card size="small">
      <Flex justify="space-between" align="start" gap={8}>
        <Flex vertical>
          <b className="mono">{f.amount(op)}</b>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {`${f.when(op)} · ${f.place(op)}`}
          </Typography.Text>
        </Flex>
        <StatusBadge group="operation" value={op.status} />
      </Flex>
      <Flex justify="space-between" gap={8} style={{ marginTop: 8, fontSize: 13 }}>
        <span>{`${f.product(op)} · ${f.term(op)}`}</span>
        <Typography.Text type="secondary" className="mono">
          {op.card}
        </Typography.Text>
      </Flex>
      <Typography.Text type="secondary" className="mono" style={{ fontSize: 12 }}>
        {`RRN ${op.rrn}`}
      </Typography.Text>
    </Card>
  );
}

/** Operations as a table on desktop and as stacked cards on phones. */
export function OperationsList({ page, loading, error, onRetry, onPage }: Props) {
  const { t } = useTranslation(['operations', 'ui']);
  const screens = Grid.useBreakpoint();
  const columns = useColumns();

  if (error && !page) {
    return (
      <Card>
        <Result
          status="warning"
          title={t('ui:state.loadFailed')}
          subTitle={describeError(error)}
          extra={<Button onClick={onRetry}>{t('ui:actions.reload')}</Button>}
        />
      </Card>
    );
  }

  const empty = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('empty')} />;
  const pagination = {
    current: page?.page ?? 1,
    pageSize: page?.pageSize ?? 20,
    total: page?.total ?? 0,
    showSizeChanger: true,
    onChange: onPage,
    showTotal: (count: number) => t('ui:pagination.total', { count }),
  };

  if (!screens.md) {
    return (
      <Spin spinning={loading}>
        <Flex vertical gap={8}>
          {page?.items.length ? page.items.map((op) => <OperationCard key={op.id} op={op} />) : empty}
          {!!page?.total && <Pagination {...pagination} simple style={{ alignSelf: 'center' }} />}
        </Flex>
      </Spin>
    );
  }

  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<Operation>
        rowKey="id"
        columns={columns}
        dataSource={page?.items}
        loading={loading}
        locale={{ emptyText: empty }}
        scroll={TABLE_SCROLL}
        pagination={pagination}
      />
    </Card>
  );
}
