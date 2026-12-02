import { useQuery } from '@tanstack/react-query';
import { ConfirmButton, formatPhone, useAction } from '@uzcard/ui';
import { Button, Card, Col, Flex, Row, Table, Typography, type TableProps } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys, staffQueries, type Member, type MemberStatus } from '../api';
import { useRoleName } from '../useRoleName';
import { MemberDrawer } from './MemberDrawer';
import { StaffLog } from './StaffLog';

type RowAction = 'edit' | 'block' | 'resend' | 'unblock';

const ACTIONS: Record<MemberStatus, RowAction[]> = {
  active: ['edit', 'block'],
  invited: ['resend', 'edit'],
  expired: ['resend', 'edit'],
  blocked: ['unblock'],
};

export function MembersTab({
  drawer,
  setDrawer,
}: {
  drawer: Member | 'new' | null;
  setDrawer: (value: Member | 'new' | null) => void;
}) {
  const { t } = useTranslation('staff');
  const merchantId = useMerchantId();
  const roleName = useRoleName();
  const members = useQuery(staffQueries.members(merchantId));
  const roles = useQuery(staffQueries.roles(merchantId));
  const [busyId, setBusyId] = useState<string | null>(null);
  const invalidate = [staffKeys.all(merchantId)];

  const resend = useAction((m: Member) => staffApi.resend(merchantId, m.id), {
    invalidate,
    success: t('toast.invited'),
  });
  const setBlocked = useAction(
    ({ member, blocked }: { member: Member; blocked: boolean }) =>
      staffApi.setBlocked(merchantId, member.id, blocked),
    { invalidate, success: (m, v) => t(v.blocked ? 'toast.blocked' : 'toast.unblocked', { name: m.name }) },
  );

  const run = (action: Exclude<RowAction, 'edit'>, member: Member) => {
    setBusyId(member.id);
    const done = { onSettled: () => setBusyId(null) };
    if (action === 'resend') resend.mutate(member, done);
    else setBlocked.mutate({ member, blocked: action === 'block' }, done);
  };

  const actionButton = (action: RowAction, member: Member) => {
    if (action === 'edit') {
      return (
        <Button key={action} size="small" onClick={() => setDrawer(member)}>
          {t('actions.edit')}
        </Button>
      );
    }
    const common = { size: 'small' as const, loading: busyId === member.id };
    if (action === 'block') {
      return (
        <ConfirmButton
          key={action}
          {...common}
          danger
          confirm={t('confirmBlock', { name: member.name })}
          onConfirm={() => run(action, member)}
        >
          {t(`actions.${action}`)}
        </ConfirmButton>
      );
    }
    return (
      <Button
        key={action}
        {...common}
        type={action === 'resend' ? 'primary' : 'default'}
        onClick={() => run(action, member)}
      >
        {t(`actions.${action}`)}
      </Button>
    );
  };

  const columns: TableProps<Member>['columns'] = [
    {
      title: t('columns.member'),
      key: 'member',
      render: (_, m) => (
        <Flex vertical>
          <Typography.Text strong>{m.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatPhone(m.phone)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('columns.role'),
      key: 'role',
      render: (_, m) => {
        const role = roles.data?.find((r) => r.id === m.roleId);
        return (
          <Flex gap={6} align="center">
            {roleName(role)}
            {role && !role.system && (
              <Pill tone="neutral" plain>
                {t('roles.custom')}
              </Pill>
            )}
          </Flex>
        );
      },
    },
    {
      title: t('columns.scope'),
      key: 'scope',
      render: (_, m) =>
        m.scope === 'all' ? t('scope.all') : m.scopeBranches.map((b) => b.shortName).join(' · '),
    },
    {
      title: t('columns.status'),
      key: 'status',
      render: (_, m) => <StatusBadge group="employee" value={m.status} />,
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      align: 'right',
      render: (_, m) =>
        !m.isOwner && (
          <Flex gap={6} justify="end">
            {ACTIONS[m.status].map((a) => actionButton(a, m))}
          </Flex>
        ),
    },
  ];

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={16}>
        <Card styles={{ body: { padding: 0 } }}>
          <Table<Member>
            rowKey="id"
            columns={columns}
            dataSource={members.data}
            loading={members.isFetching}
            pagination={false}
            scroll={{ x: 760 }}
          />
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <StaffLog />
      </Col>
      <MemberDrawer
        key={drawer === 'new' ? 'new' : (drawer?.id ?? 'closed')}
        open={drawer !== null}
        member={drawer === 'new' ? null : drawer}
        onClose={() => setDrawer(null)}
      />
    </Row>
  );
}
