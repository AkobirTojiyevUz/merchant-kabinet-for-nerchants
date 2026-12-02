import { MoreOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatPhone, useAction } from '@uzcard/ui';
import { App, Button, Card, Dropdown, Flex, Table, Typography, type TableProps } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys, staffQueries, type Member, type MemberStatus } from '../api';
import { useRoleName } from '../useRoleName';
import { MemberDrawer } from './MemberDrawer';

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
  const { t } = useTranslation(['staff', 'ui']);
  const { modal } = App.useApp();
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

  const run = (action: RowAction, member: Member) => {
    if (action === 'edit') return setDrawer(member);
    const done = { onSettled: () => setBusyId(null) };
    const execute = () => {
      setBusyId(member.id);
      if (action === 'resend') resend.mutate(member, done);
      else setBlocked.mutate({ member, blocked: action === 'block' }, done);
    };
    if (action !== 'block') return execute();
    modal.confirm({
      title: t('confirmBlock', { name: member.name }),
      okText: t('actions.block'),
      okButtonProps: { danger: true },
      cancelText: t('ui:actions.cancel'),
      onOk: execute,
    });
  };

  const columns: TableProps<Member>['columns'] = [
    {
      title: t('columns.member'),
      key: 'member',
      render: (_, m) => (
        <Flex vertical>
          <Typography.Text strong style={{ whiteSpace: 'nowrap' }}>
            {m.name}
          </Typography.Text>
          <Typography.Text type="secondary" className="mono" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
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
          <Flex gap={6} align="center" wrap>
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
      key: 'actions',
      align: 'right',
      width: 64,
      render: (_, m) =>
        !m.isOwner && (
          <Dropdown
            trigger={['click']}
            menu={{
              items: ACTIONS[m.status].map((action) => ({
                key: action,
                label: t(`actions.${action}`),
                danger: action === 'block',
              })),
              onClick: ({ key }) => run(key as RowAction, m),
            }}
          >
            <Button
              type="text"
              icon={<MoreOutlined />}
              loading={busyId === m.id}
              aria-label={t('columns.actions')}
            />
          </Dropdown>
        ),
    },
  ];

  return (
    <>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Member>
          rowKey="id"
          columns={columns}
          dataSource={members.data}
          loading={members.isFetching && !members.data}
          pagination={false}
          scroll={{ x: 680 }}
        />
      </Card>
      <MemberDrawer
        key={drawer === 'new' ? 'new' : (drawer?.id ?? 'closed')}
        open={drawer !== null}
        member={drawer === 'new' ? null : drawer}
        onClose={() => setDrawer(null)}
      />
    </>
  );
}
