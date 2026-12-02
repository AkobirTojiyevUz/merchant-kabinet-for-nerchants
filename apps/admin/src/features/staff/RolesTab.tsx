import { CheckOutlined, MinusOutlined } from '@ant-design/icons';
import { Card, Col, Row, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { PERMISSIONS, ROLE_PERMISSIONS, type Permission } from '@/shared/auth/permissions';
import type { StaffRole } from '@/shared/types/domain';
import type { StaffMember } from './types';

const ROLES = Object.keys(ROLE_PERMISSIONS) as StaffRole[];

export function RolesTab({ staff }: { staff: StaffMember[] }) {
  const { t } = useTranslation(['staff', 'common']);

  const columns: TableProps<{ permission: Permission }>['columns'] = [
    {
      title: t('roles.permission'),
      dataIndex: 'permission',
      fixed: 'start',
      render: (permission: Permission) => t(`permission.${permission}` as 'permission.funnel.view'),
    },
    ...ROLES.map((role) => ({
      title: t(`common:role.${role}`),
      key: role,
      align: 'center' as const,
      render: (_: unknown, row: { permission: Permission }) =>
        ROLE_PERMISSIONS[role].includes(row.permission) ? (
          <CheckOutlined style={{ color: 'var(--color-success)' }} aria-label="+" />
        ) : (
          <MinusOutlined style={{ color: 'var(--color-border-strong)' }} aria-label="—" />
        ),
    })),
  ];

  return (
    <Row gutter={[16, 16]}>
      {ROLES.map((role) => (
        <Col key={role} xs={24} sm={12} xl={6}>
          <Card size="small" title={t(`common:role.${role}`)} style={{ height: '100%' }}>
            <Typography.Paragraph style={{ marginBottom: 8 }}>
              {t(`roles.description.${role}`)}
            </Typography.Paragraph>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('roles.members', { count: staff.filter((s) => s.role === role).length })}
            </Typography.Text>
          </Card>
        </Col>
      ))}
      <Col span={24}>
        <Card styles={{ body: { padding: 0 } }}>
          <Table
            rowKey="permission"
            size="middle"
            columns={columns}
            dataSource={PERMISSIONS.map((permission) => ({ permission }))}
            pagination={false}
            scroll={{ x: 720 }}
          />
        </Card>
      </Col>
    </Row>
  );
}
