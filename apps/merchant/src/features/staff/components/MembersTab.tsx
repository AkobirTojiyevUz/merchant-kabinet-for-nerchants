import { EditOutlined, SendOutlined, StopOutlined, UnlockOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { CellText, DataTable, formatPhone, RowActions, useAction, type RowActionTone } from '@uzcard/ui';
import { Flex, type TableProps } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys, staffQueries, type Member, type MemberStatus } from '../api';
import { useRoleName } from '../useRoleName';
import { MemberDrawer } from './MemberDrawer';

type RowAction = 'edit' | 'block' | 'resend' | 'unblock';

const ACTIONS: Record<MemberStatus, RowAction[]> = {
  active: ['edit', 'block'],
  // a block also withdraws the open invitation
  invited: ['resend', 'edit', 'block'],
  expired: ['resend', 'edit', 'block'],
  blocked: ['unblock'],
};

const ACTION_LOOK: Record<RowAction, { icon: ReactNode; tone: RowActionTone }> = {
  edit: { icon: <EditOutlined />, tone: 'primary' },
  resend: { icon: <SendOutlined />, tone: 'primary' },
  block: { icon: <StopOutlined />, tone: 'danger' },
  unblock: { icon: <UnlockOutlined />, tone: 'success' },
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
  const [busy, setBusy] = useState<{ id: string; action: RowAction } | null>(null);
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
    const done = { onSettled: () => setBusy(null) };
    setBusy({ id: member.id, action });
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

  // the tiles keep their clicks: a click on one never opens the member
  const rowActions = (m: Member) =>
    !m.isOwner && (
      <RowActions<RowAction>
        busy={busy?.id === m.id ? busy.action : null}
        actions={ACTIONS[m.status].map((action) => ({
          key: action,
          label: t(`actions.${action}`),
          ...ACTION_LOOK[action],
          danger: action === 'block',
          confirm:
            action === 'block'
              ? { title: t('confirmBlock', { name: m.name }), okText: t('actions.block') }
              : undefined,
        }))}
        onSelect={(action) => run(action, m)}
      />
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
    { title: t('columns.role'), key: 'role', width: 160, render: (_, m) => role(m) },
    { title: t('columns.scope'), key: 'scope', width: 180, render: (_, m) => scope(m) },
    {
      title: t('columns.status'),
      align: 'center' as const,
      key: 'status',
      width: 160,
      render: (_, m) => <StatusBadge group="employee" value={m.status} />,
    },
    {
      key: 'actions',
      align: 'center',
      width: 460,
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
        scrollX={1200}
        // on a phone the action tiles take their own line under the member
        renderMobile={(m) => (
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
