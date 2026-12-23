import { Button, Card, Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import type { Operation } from '@/features/operations/types';
import { useOperationFormat } from '@/features/operations/useOperationFormat';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export function RecentSales({ operations }: { operations: Operation[] }) {
  const { t } = useTranslation('home');
  const navigate = useNavigate();
  const f = useOperationFormat();

  return (
    <Card
      title={t('recent.title')}
      extra={
        <Button type="link" onClick={() => void navigate(cabinetPath('operations'))}>
          {t('recent.all')}
        </Button>
      }
      style={{ height: '100%' }}
      styles={{ body: { padding: 0 } }}
    >
      <Table<Operation>
        rowKey="id"
        size="middle"
        pagination={false}
        scroll={{ x: 560 }}
        dataSource={operations}
        locale={{ emptyText: t('sales.empty') }}
        columns={[
          { title: t('recent.time'), align: 'center', key: 'at', render: (_, op) => f.when(op) },
          { title: t('recent.place'), key: 'place', render: (_, op) => f.place(op) },
          {
            title: t('recent.amount'),
            key: 'amount',
            align: 'right',
            render: (_, op) => <b className="mono">{f.amount(op)}</b>,
          },
          { title: t('recent.term'), align: 'center', key: 'term', render: (_, op) => f.term(op) },
          {
            title: t('recent.status'),
            align: 'center' as const,
            key: 'status',
            render: (_, op) => <StatusBadge group="operation" value={op.status} />,
          },
        ]}
      />
    </Card>
  );
}
