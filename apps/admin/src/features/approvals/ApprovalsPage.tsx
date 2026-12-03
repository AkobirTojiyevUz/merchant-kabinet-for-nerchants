import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Popconfirm, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { merchantKeys } from '@/features/merchants/api';
import { monitoringKeys } from '@/features/monitoring/api';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { approvalKeys, approvalQueries, approvalsApi, type Decision } from './api';
import type { Approval } from './types';
import { formatDate, PageHeader, useAction } from '@uzcard/ui';

/** Approving one request may change any of these screens. */
const AFFECTED = [
  approvalKeys.all,
  merchantKeys.all,
  monitoringKeys.all,
  ['dictionaries'],
  ['navigation'],
] as const;

function DecisionButtons({ approval }: { approval: Approval }) {
  const { t } = useTranslation(['approvals', 'common', 'ui']);
  const decide = useAction(approvalsApi.decide, {
    invalidate: AFFECTED,
    success: (_, { decision }) => (decision === 'approve' ? t('approved') : t('rejected')),
  });
  const action = t(`kind.${approval.kind}`);
  const pending = (decision: Decision) => decide.isPending && decide.variables.decision === decision;

  return (
    <Flex gap={8} justify="flex-end">
      <Popconfirm
        title={t('confirmTitle', { action })}
        description={t('confirmBody')}
        onConfirm={() => decide.mutateAsync({ id: approval.id, decision: 'approve' })}
      >
        <Button type="primary" size="small" loading={pending('approve')} disabled={decide.isPending}>
          {t('ui:actions.confirm')}
        </Button>
      </Popconfirm>
      <Popconfirm
        title={t('rejectTitle', { action })}
        okButtonProps={{ danger: true }}
        onConfirm={() => decide.mutateAsync({ id: approval.id, decision: 'reject' })}
      >
        <Button size="small" loading={pending('reject')} disabled={decide.isPending}>
          {t('ui:actions.reject')}
        </Button>
      </Popconfirm>
    </Flex>
  );
}

export function ApprovalsPage() {
  const { t } = useTranslation(['approvals', 'common', 'ui']);
  const { user } = useAuth();
  const query = useQuery(approvalQueries.list());
  const isOwn = (a: Approval) => a.createdBy.id === user?.id;

  const columns: TableProps<Approval>['columns'] = [
    {
      title: t('columns.action'),
      dataIndex: 'kind',
      render: (kind: Approval['kind']) => <b>{t(`kind.${kind}`)}</b>,
    },
    {
      title: t('columns.target'),
      key: 'target',
      render: (_, a) => (a.merchantId ? <Link to={`/merchants/${a.merchantId}`}>{a.target}</Link> : a.target),
    },
    {
      title: t('columns.author'),
      key: 'author',
      render: (_, a) => (
        <Flex vertical style={{ whiteSpace: 'nowrap' }}>
          {isOwn(a) ? t('you') : a.createdBy.name}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatDate(a.createdAt, 'dateTime')}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('columns.reason'),
      dataIndex: 'reason',
      render: (reason: string) => <span style={{ fontSize: 13 }}>{reason}</span>,
    },
    {
      title: t('columns.decision'),
      key: 'decision',
      align: 'right',
      render: (_, a) =>
        isOwn(a) ? <Pill tone="neutral">{t('waitingOther')}</Pill> : <DecisionButtons approval={a} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Approval>
          rowKey="id"
          columns={columns}
          dataSource={query.data}
          loading={query.isPending}
          pagination={false}
          scroll={{ x: 900 }}
          locale={{ emptyText: t('empty') }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('ui:fourEyes.ownAction')}
      </Typography.Text>
    </div>
  );
}
