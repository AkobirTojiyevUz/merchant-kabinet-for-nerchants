import { useQuery } from '@tanstack/react-query';
import { CellText, DataTable, formatPhone, RowActions, useAction } from '@uzcard/ui';
import { Flex, type TableProps } from 'antd';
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
    setBusyId(member.id);
    if (action === 'resend') resend.mutate(member, done);
    else setBlocked.mutate({ member, blocked: action === 'block' }, done);
  };

  const role = (m: Member) => {
    const found = roles.data?.find((r) => r.id === m.roleId);
    return (
      <Flex gap={6} align="center" wrap>
        {roleName(found)}
        {found && !found.system && (
          <Pill tone="neutral" plain>
            {t('roles.custom')}
          </Pill>
        )}
      </Flex>
    );
  };

  const scope = (m: Member) =>
    m.scope === 'all' ? t('scope.all') : m.scopeBranches.map((b) => b.shortName).join(' · ');

  // clicks on the menu stay in the menu and don't open the member
  const rowActions = (m: Member) =>
    !m.isOwner && (
      <div onClick={(e) => e.stopPropagation()}>
        <RowActions<RowAction>
          loading={busyId === m.id}
          actions={ACTIONS[m.status].map((action) => ({
            key: action,
            label: t(`actions.${action}`),
            danger: action === 'block',
            confirm:
              action === 'block'
                ? { title: t('confirmBlock', { name: m.name }), okText: t('actions.block') }
                : undefined,
          }))}
          onSelect={(action) => run(action, m)}
        />
      </div>
    );

  // the sticky header fixes the table layout: every column but the member has a planned width
  const columns: TableProps<Member>['columns'] = [
    {
      title: t('columns.member'),
      key: 'member',
      render: (_, m) => (
        <CellText strong primary={m.name} secondary={<span className="mono">{formatPhone(m.phone)}</span>} />
      ),
    },
    { title: t('columns.role'), key: 'role', width: 220, render: (_, m) => role(m) },
    { title: t('columns.scope'), key: 'scope', width: 220, render: (_, m) => scope(m) },
    {
      title: t('columns.status'),
      key: 'status',
      width: 160,
      render: (_, m) => <StatusBadge group="employee" value={m.status} />,
    },
    {
      key: 'actions',
      align: 'right',
      width: 64,
      className: 'uz-cell--actions',
      render: (_, m) => rowActions(m),
    },
  ];

  return (
    <>
      <DataTable<Member>
        rowKey="id"
        columns={columns}
        rows={members.data}
        loading={members.isFetching && !members.data}
        onRowClick={(m) => {
          if (!m.isOwner && ACTIONS[m.status].includes('edit')) setDrawer(m);
        }}
        renderMobile={(m) => (
          <Flex justify="space-between" align="start" gap={8}>
            <Flex vertical gap={8}>
              <CellText
                strong
                primary={m.name}
                secondary={<span className="mono">{formatPhone(m.phone)}</span>}
              />
              <CellText primary={role(m)} secondary={scope(m)} />
              <span>
                <StatusBadge group="employee" value={m.status} />
              </span>
            </Flex>
            {rowActions(m)}
          </Flex>
        )}
      />
      <MemberDrawer
        key={drawer === 'new' ? 'new' : (drawer?.id ?? 'closed')}
        open={drawer !== null}
        member={drawer === 'new' ? null : drawer}
        onClose={() => setDrawer(null)}
      />
    </>
  );
}
