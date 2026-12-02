import type { UseQueryResult } from '@tanstack/react-query';
import { Card, Flex, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import type { StaffRole } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { StaffMember } from './types';
import { formatDate } from '@uzcard/ui';

export function UsersTab({ query }: { query: UseQueryResult<StaffMember[]> }) {
  const { t } = useTranslation(['staff', 'common']);

  const columns: TableProps<StaffMember>['columns'] = [
    {
      title: t('users.columns.employee'),
      key: 'employee',
      render: (_, member) => (
        <Flex vertical>
          <b>{member.name}</b>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {member.login}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('users.columns.role'),
      dataIndex: 'role',
      render: (role: StaffRole) => t(`common:role.${role}`),
    },
    {
      title: t('users.columns.lastLogin'),
      dataIndex: 'lastLoginAt',
      render: (at: string | null) => formatDate(at, 'dateTime'),
    },
    {
      title: t('users.columns.status'),
      dataIndex: 'status',
      render: (status: StaffMember['status']) => <StatusBadge group="staff" value={status} />,
    },
  ];

  return (
    <Flex vertical gap={8}>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<StaffMember>
          rowKey="id"
          columns={columns}
          dataSource={query.data}
          loading={query.isPending}
          pagination={false}
          scroll={{ x: 600 }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('users.sessionHint')}
      </Typography.Text>
    </Flex>
  );
}
