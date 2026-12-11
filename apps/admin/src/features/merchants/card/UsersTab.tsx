import { Card, Flex, Table, Typography, type TableProps } from 'antd';
import { formatDate, formatPhone, RowActions, useAction, type RowAction } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantsApi } from '../api';
import type { MerchantUser, MerchantUserAction, MerchantUserStatus, MerchantWithCategory } from '../types';

const STATUS_TONE: Record<MerchantUserStatus, 'success' | 'danger' | 'warning'> = {
  active: 'success',
  locked: 'danger',
  invited: 'warning',
  blocked: 'danger',
};

function TwoFactorPill({ user }: { user: MerchantUser }) {
  const { t } = useTranslation('merchants');
  if (user.twoFactorResetPending) return <Pill tone="warning">{t('detail.users.twoFactor.pending')}</Pill>;
  return user.twoFactor ? (
    <Pill tone="success">{t('detail.users.twoFactor.on')}</Pill>
  ) : (
    <Pill tone="neutral">{t('detail.users.twoFactor.off')}</Pill>
  );
}

/** Only the actions that make sense for the user's current state. */
function availableActions(user: MerchantUser): MerchantUserAction[] {
  const actions: MerchantUserAction[] = [];
  if (user.status === 'locked') actions.push('unlock');
  if (user.status === 'active' || user.status === 'locked') actions.push('reset_password');
  if (user.twoFactor && !user.twoFactorResetPending) actions.push('reset_2fa');
  if (user.status === 'invited') actions.push('resend_invite');
  if (user.status !== 'invited') actions.push('end_sessions');
  actions.push(user.status === 'blocked' ? 'unblock' : 'block');
  return actions;
}

function UserActions({ merchantId, user }: { merchantId: string; user: MerchantUser }) {
  const { t } = useTranslation(['merchants', 'ui']);
  const run = useAction(merchantsApi.userAction, {
    invalidate: [merchantKeys.detail(merchantId), ['approvals'], ['navigation']],
    success: (_, { action }) => t(`detail.users.done.${action}`, { phone: formatPhone(user.phone) }),
  });

  const confirmFor = (action: MerchantUserAction): RowAction<MerchantUserAction>['confirm'] => {
    switch (action) {
      case 'reset_2fa':
        return {
          title: t('detail.users.confirm.reset_2fa'),
          description: t('detail.users.confirm.reset_2faBody'),
        };
      case 'block':
        return { title: t('detail.users.confirm.block'), description: t('detail.users.confirm.blockBody') };
      case 'end_sessions':
        return { title: t('detail.users.confirm.end_sessions') };
      default:
        return undefined;
    }
  };

  return (
    <RowActions<MerchantUserAction>
      loading={run.isPending}
      actions={availableActions(user).map((action) => ({
        key: action,
        label: t(`detail.users.actions.${action}`),
        danger: action === 'block',
        confirm: confirmFor(action),
      }))}
      onSelect={(action) => run.mutate({ id: merchantId, userId: user.id, action })}
    />
  );
}

export function UsersTab({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation('merchants');
  const { can } = useAuth();

  const columns: TableProps<MerchantUser>['columns'] = [
    {
      title: t('detail.users.columns.user'),
      key: 'user',
      render: (_, user) => (
        <Flex vertical>
          <Typography.Text strong>{user.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {[
              user.branchName
                ? `${t(`detail.users.role.${user.role}`)} · ${user.branchName}`
                : t(`detail.users.role.${user.role}`),
              user.login,
              formatPhone(user.phone),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('detail.users.columns.status'),
      dataIndex: 'status',
      render: (status: MerchantUserStatus) => (
        <Pill tone={STATUS_TONE[status]}>{t(`detail.users.status.${status}`)}</Pill>
      ),
    },
    {
      title: t('detail.users.columns.twoFactor'),
      key: 'twoFactor',
      render: (_, user) => <TwoFactorPill user={user} />,
    },
    {
      title: t('detail.users.columns.lastLogin'),
      dataIndex: 'lastLoginAt',
      render: (at: string | null) => <span style={{ whiteSpace: 'nowrap' }}>{formatDate(at, 'short')}</span>,
    },
    ...(can('merchants.manage')
      ? [
          {
            key: 'actions',
            align: 'right' as const,
            width: 56,
            render: (_: unknown, user: MerchantUser) => <UserActions merchantId={merchant.id} user={user} />,
          },
        ]
      : []),
  ];

  return (
    <Flex vertical gap={12}>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<MerchantUser>
          rowKey="id"
          columns={columns}
          dataSource={merchant.users}
          pagination={false}
          scroll={{ x: 820 }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('detail.users.note')}
      </Typography.Text>
    </Flex>
  );
}
