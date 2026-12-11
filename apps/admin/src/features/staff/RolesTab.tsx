import { useQuery } from '@tanstack/react-query';
import { Card, Checkbox, Flex, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { LOCKED_ROLE, PERMISSIONS, type Permission } from '@/shared/auth/permissions';
import { STAFF_ROLES } from '@/shared/types/domain';
import { staffApi, staffKeys, staffQueries } from './api';
import type { StaffMember } from './types';
import { QueryState, useAction } from '@uzcard/ui';

export function RolesTab({ staff }: { staff: StaffMember[] }) {
  const { t } = useTranslation(['staff', 'common']);
  const query = useQuery(staffQueries.roles());
  const save = useAction(staffApi.setRolePermissions, {
    invalidate: [staffKeys.roles()],
    success: t('roles.saved'),
  });

  return (
    <QueryState query={query}>
      {(matrix) => {
        const columns: TableProps<{ permission: Permission }>['columns'] = [
          {
            title: t('roles.permission'),
            dataIndex: 'permission',
            fixed: 'start',
            render: (permission: Permission) => t(`permission.${permission}` as 'permission.funnel.view'),
          },
          ...STAFF_ROLES.map((role) => ({
            title: t(`common:role.${role}`),
            key: role,
            align: 'center' as const,
            width: 132,
            render: (_: unknown, { permission }: { permission: Permission }) => {
              const granted = matrix[role].includes(permission);
              return (
                <Checkbox
                  aria-label={`${t(`common:role.${role}`)} · ${t(`permission.${permission}` as 'permission.funnel.view')}`}
                  checked={granted}
                  disabled={role === LOCKED_ROLE || (save.isPending && save.variables.role === role)}
                  onChange={(e) =>
                    save.mutate({
                      role,
                      permissions: e.target.checked
                        ? [...matrix[role], permission]
                        : matrix[role].filter((p) => p !== permission),
                    })
                  }
                />
              );
            },
          })),
        ];

        return (
          <Flex vertical gap={16}>
            <Flex gap={16} wrap>
              {STAFF_ROLES.map((role) => (
                <Card key={role} size="small" title={t(`common:role.${role}`)} style={{ flex: '1 1 220px' }}>
                  <Typography.Paragraph style={{ marginBottom: 8 }}>
                    {t(`roles.description.${role}`)}
                  </Typography.Paragraph>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {t('roles.members', { count: staff.filter((s) => s.role === role).length })}
                  </Typography.Text>
                </Card>
              ))}
            </Flex>
            <Card styles={{ body: { padding: 0 } }}>
              <Table
                rowKey="permission"
                size="middle"
                columns={columns}
                dataSource={PERMISSIONS.map((permission) => ({ permission }))}
                pagination={false}
                scroll={{ x: 900 }}
              />
            </Card>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('roles.note')}
            </Typography.Text>
          </Flex>
        );
      }}
    </QueryState>
  );
}
