import type { UseQueryResult } from '@tanstack/react-query';
import { Card, Flex, Form, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { LATIN_LOGIN, STAFF_ROLES, type StaffRole } from '@/shared/types/domain';
import { FormDrawer } from '@/shared/ui/FormDrawer';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys } from './api';
import type { NewStaffMember, StaffCommand, StaffMember } from './types';
import { formatDate, RowActions, useAction } from '@uzcard/ui';

interface Props {
  query: UseQueryResult<StaffMember[]>;
  creating: boolean;
  onCloseCreate: () => void;
}

/** What can be done with another employee in their current state. */
function commandsFor(member: StaffMember): StaffCommand[] {
  if (member.status === 'blocked') return ['reset_password', 'unblock'];
  if (member.status === 'invited') return ['block'];
  return member.status === 'active'
    ? ['reset_password', 'end_session', 'block']
    : ['reset_password', 'block'];
}

export function UsersTab({ query, creating, onCloseCreate }: Props) {
  const { t } = useTranslation(['staff', 'common', 'ui']);
  const { user } = useAuth();
  const invalidate = [staffKeys.list()];
  const roleOptions = STAFF_ROLES.map((role) => ({ value: role, label: t(`common:role.${role}`) }));

  const invite = useAction(staffApi.invite, { invalidate, success: t('users.invited') });
  const setRole = useAction(staffApi.setRole, { invalidate, success: t('users.roleChanged') });
  const run = useAction(staffApi.run, {
    invalidate,
    success: (_, { command }) => t(`users.done.${command}`),
  });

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
      key: 'role',
      width: 200,
      render: (_, member) => (
        <Select<StaffRole>
          size="small"
          value={member.role}
          options={roleOptions}
          disabled={member.id === user?.id}
          loading={setRole.isPending && setRole.variables.id === member.id}
          onChange={(role) => setRole.mutate({ id: member.id, role })}
          style={{ width: '100%', minWidth: 150 }}
          aria-label={t('users.columns.role')}
        />
      ),
    },
    {
      title: t('users.columns.lastLogin'),
      dataIndex: 'lastLoginAt',
      render: (at: string | null) => (at ? formatDate(at, 'dateTime') : <span className="muted">—</span>),
    },
    {
      title: t('users.columns.status'),
      dataIndex: 'status',
      render: (status: StaffMember['status']) => <StatusBadge group="staff" value={status} />,
    },
    {
      key: 'actions',
      align: 'right',
      width: 96,
      render: (_, member) =>
        member.id === user?.id ? (
          <Pill tone="info" plain>
            {t('users.you')}
          </Pill>
        ) : (
          <RowActions<StaffCommand>
            loading={run.isPending && run.variables.id === member.id}
            actions={commandsFor(member).map((command) => ({
              key: command,
              label: t(`users.command.${command}`),
              danger: command === 'block',
              confirm:
                command === 'unblock'
                  ? undefined
                  : {
                      title: t(`users.confirm.${command}`, { name: member.name }),
                      description: t(`users.hint.${command}`),
                    },
            }))}
            onSelect={(command) => run.mutate({ id: member.id, command })}
          />
        ),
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
          tableLayout="auto"
          scroll={{ x: 760 }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('users.sessionHint')}
      </Typography.Text>

      <FormDrawer<NewStaffMember>
        open={creating}
        title={t('users.create')}
        submitText={t('users.submit')}
        note={t('users.createNote')}
        initialValues={{ role: 'operations' }}
        loading={invite.isPending}
        onClose={onCloseCreate}
        onSubmit={(values) =>
          invite.mutate({ ...values, login: values.login.trim().toLowerCase() }, { onSuccess: onCloseCreate })
        }
      >
        <Form.Item
          name="name"
          label={t('ui:form.fullName')}
          rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
        >
          <Input maxLength={80} />
        </Form.Item>
        <Form.Item
          name="login"
          label={t('users.login')}
          extra={t('users.loginHint')}
          rules={[
            { required: true, message: t('ui:form.required') },
            { pattern: LATIN_LOGIN, message: t('users.loginInvalid') },
            {
              validator: (_, login: string | undefined) =>
                login && query.data?.some((s) => s.login === login.trim().toLowerCase())
                  ? Promise.reject(new Error(t('users.loginTaken')))
                  : Promise.resolve(),
            },
          ]}
        >
          <Input maxLength={32} autoComplete="off" spellCheck={false} />
        </Form.Item>
        <Form.Item name="role" label={t('users.columns.role')}>
          <Select options={roleOptions} />
        </Form.Item>
      </FormDrawer>
    </Flex>
  );
}
