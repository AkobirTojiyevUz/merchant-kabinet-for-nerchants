import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Segmented, Table, Typography, type TableProps } from 'antd';
import { formatDate, formatInn, formatPhone, PageHeader, useAction, useUrlFilters } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { Pill } from '@/shared/ui/StatusBadge';
import { registrationKeys, registrationQueries, registrationsApi } from './api';
import { REGISTRATION_REASON_GROUPS, type UnfinishedRegistration } from './types';

const ALL = 'all';
const secondary = { fontSize: 12 } as const;

function RowButtons({ row }: { row: UnfinishedRegistration }) {
  const { t } = useTranslation('registrations');
  const invalidate = [registrationKeys.all] as const;
  const remind = useAction(registrationsApi.remind, {
    invalidate,
    success: t('reminded', { phone: formatPhone(row.phone) }),
  });
  const notify = useAction(registrationsApi.notifyAgent, {
    success: t('sentToAgent', { name: row.ownerName }),
  });

  return (
    <Flex gap={8} justify="flex-end" wrap>
      <Button
        size="small"
        disabled={row.remindedToday}
        loading={remind.isPending}
        onClick={() => remind.mutate(row.id)}
      >
        {row.remindedToday ? t('remindedToday') : t('remind')}
      </Button>
      {row.channel === 'agent' && row.ownerName && (
        <Button size="small" type="link" loading={notify.isPending} onClick={() => notify.mutate(row.id)}>
          {t('toAgent')}
        </Button>
      )}
    </Flex>
  );
}

export function RegistrationsPage() {
  const { t } = useTranslation(['registrations', 'common']);
  const [filters, setFilters] = useUrlFilters({ reason: ALL });
  const query = useQuery(registrationQueries.list());
  const rows = query.data ?? [];
  const visible = filters.reason === ALL ? rows : rows.filter((r) => r.group === filters.reason);
  const count = (group: string) => rows.filter((r) => r.group === group).length;

  const columns: TableProps<UnfinishedRegistration>['columns'] = [
    {
      title: t('columns.organization'),
      key: 'organization',
      render: (_, row) => (
        <Flex vertical>
          <Typography.Text strong>{row.name}</Typography.Text>
          <Typography.Text type="secondary" style={secondary}>
            <span style={{ whiteSpace: 'nowrap' }}>{t('inn', { inn: formatInn(row.inn) })}</span>
            {' · '}
            <span style={{ whiteSpace: 'nowrap' }}>{formatPhone(row.phone)}</span>
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('columns.channel'),
      key: 'channel',
      render: (_, row) => (
        <Flex vertical>
          <span>{t(`common:channel.${row.channel}`)}</span>
          {row.ownerName && (
            <Typography.Text type="secondary" style={secondary}>
              {row.ownerName}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: t('columns.step'),
      key: 'step',
      render: (_, row) => (
        <Pill tone={row.group === 'terms' ? 'neutral' : 'warning'}>{t(`step.${row.step}`)}</Pill>
      ),
    },
    {
      title: t('columns.reason'),
      key: 'reason',
      width: 260,
      render: (_, row) => <span style={{ fontSize: 13 }}>{t(`issue.${row.issue}`, row.issueParams)}</span>,
    },
    {
      title: t('columns.since'),
      dataIndex: 'startedAt',
      render: (at: string) => <span style={{ whiteSpace: 'nowrap' }}>{formatDate(at, 'short')}</span>,
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      align: 'right',
      render: (_, row) => <RowButtons row={row} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />

      <Segmented
        value={filters.reason}
        onChange={(reason) => setFilters({ reason: String(reason) })}
        options={[
          { value: ALL, label: t('filters.all', { count: rows.length }) },
          ...REGISTRATION_REASON_GROUPS.map((group) => ({
            value: group,
            label: t(`filters.${group}`, { count: count(group) }),
          })),
        ]}
      />

      <Card styles={{ body: { padding: 0 } }}>
        <Table<UnfinishedRegistration>
          rowKey="id"
          columns={columns}
          dataSource={visible}
          loading={query.isPending}
          pagination={visible.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
          scroll={{ x: 960 }}
          locale={{ emptyText: t('empty') }}
        />
      </Card>

      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('note')}
      </Typography.Text>
    </div>
  );
}
