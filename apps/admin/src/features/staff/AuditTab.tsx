import { LockOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Card, Flex, Select, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import type { StaffRef } from '@/shared/types/domain';
import { staffQueries } from './api';
import { AUDIT_ACTIONS, type AuditAction, type AuditEntry, type StaffMember } from './types';
import { formatDate, useUrlFilters } from '@uzcard/ui';

const DEFAULT_FILTERS = { actorId: '', action: '', page: 1, pageSize: 20 };

export function AuditTab({ staff }: { staff: StaffMember[] }) {
  const { t } = useTranslation('staff');
  const [filters, setFilters] = useUrlFilters(DEFAULT_FILTERS);
  const query = useQuery(
    staffQueries.audit({
      actorId: filters.actorId || undefined,
      action: (filters.action || undefined) as AuditAction | undefined,
      page: filters.page,
      pageSize: filters.pageSize,
    }),
  );

  const columns: TableProps<AuditEntry>['columns'] = [
    {
      title: t('audit.columns.at'),
      dataIndex: 'at',
      width: 160,
      render: (at: string) => <span className="mono">{formatDate(at, 'dateTime')}</span>,
    },
    { title: t('audit.columns.actor'), dataIndex: 'actor', render: (actor: StaffRef) => actor.name },
    {
      title: t('audit.columns.action'),
      dataIndex: 'action',
      render: (action: AuditAction) => t(`audit.action.${action}`),
    },
    { title: t('audit.columns.target'), dataIndex: 'target' },
  ];

  return (
    <Flex vertical gap={12}>
      <Flex gap={8} wrap align="center">
        <Select
          value={filters.actorId}
          onChange={(actorId) => setFilters({ actorId })}
          style={{ width: 220 }}
          options={[
            { value: '', label: t('audit.allActors') },
            ...staff.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <Select
          value={filters.action}
          onChange={(action) => setFilters({ action })}
          style={{ width: 300 }}
          options={[
            { value: '', label: t('audit.allActions') },
            ...AUDIT_ACTIONS.map((a) => ({ value: a, label: t(`audit.action.${a}`) })),
          ]}
        />
        <Typography.Text type="secondary" style={{ marginInlineStart: 'auto', fontSize: 13 }}>
          <LockOutlined /> {t('audit.immutable')}
        </Typography.Text>
      </Flex>

      <Card styles={{ body: { padding: 0 } }}>
        <Table<AuditEntry>
          rowKey="id"
          size="middle"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          scroll={{ x: 720 }}
          pagination={{
            current: filters.page,
            pageSize: filters.pageSize,
            total: query.data?.total,
            onChange: (page, pageSize) => setFilters({ page, pageSize }),
          }}
        />
      </Card>
    </Flex>
  );
}
