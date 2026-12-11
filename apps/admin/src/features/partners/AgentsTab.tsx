import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Flex, Form, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { LATIN_LOGIN, REGIONS } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { partnerKeys, partnerQueries, partnersApi } from './api';
import { FormDrawer } from '@/shared/ui/FormDrawer';
import { PhoneField } from './components/PhoneField';
import type { Agent, AgentRole, NewAgent } from './types';
import { formatNumber, formatPhone, normalizePhone, RowActions, useAction } from '@uzcard/ui';

interface Props {
  creating: boolean;
  onCloseCreate: () => void;
}

const ROLES: AgentRole[] = ['agent', 'lead'];

type Command = 'reset' | 'transfer' | 'toggle';

export function AgentsTab({ creating, onCloseCreate }: Props) {
  const { t } = useTranslation(['partners', 'common', 'ui']);
  const query = useQuery(partnerQueries.agents());
  const invalidate = [partnerKeys.agents()];
  const agents = query.data ?? [];
  const leads = agents.filter((a) => a.role === 'lead' && a.status === 'active');
  const leadOptions = leads.map((l) => ({
    value: l.id,
    label: `${l.name} · ${t(`common:region.${l.region}`)}`,
  }));
  const groupSize = (lead: Agent) =>
    agents.filter((a) => a.leadId === lead.id && a.status === 'active').length;

  const create = useAction(partnersApi.createAgent, { invalidate, success: t('agents.created') });
  const reset = useAction((agent: Agent) => partnersApi.resetAgentPassword(agent.id), {
    success: t('agents.passwordReset'),
  });
  const transfer = useAction((agent: Agent) => partnersApi.transferLeads(agent.id), {
    success: (_, agent) => t('agents.transferred', { name: agent.name }),
  });
  const toggle = useAction(partnersApi.setAgentStatus, {
    invalidate,
    success: (agent) =>
      t(agent.status === 'blocked' ? 'agents.blocked' : 'agents.unblocked', { name: agent.name }),
  });
  const regroup = useAction(partnersApi.setAgentLead, {
    invalidate,
    success: (agent) => t('agents.regrouped', { name: agents.find((a) => a.id === agent.leadId)?.name }),
  });

  const busy = (agent: Agent) =>
    (reset.isPending && reset.variables.id === agent.id) ||
    (transfer.isPending && transfer.variables.id === agent.id) ||
    (toggle.isPending && toggle.variables.id === agent.id);

  const run = (command: Command, agent: Agent) => {
    if (command === 'reset') reset.mutate(agent);
    else if (command === 'transfer') transfer.mutate(agent);
    else toggle.mutate({ id: agent.id, status: agent.status === 'active' ? 'blocked' : 'active' });
  };

  const columns: TableProps<Agent>['columns'] = [
    {
      title: t('agents.columns.agent'),
      key: 'agent',
      render: (_, a) => (
        <Flex vertical>
          <b>{a.name}</b>
          <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
            {`${a.login} · ${formatPhone(a.phone)}`}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('agents.columns.role'),
      key: 'role',
      render: (_, a) => (
        <Flex vertical>
          <span>{t(`agents.role.${a.role}`)}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t(`common:region.${a.region}`)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('agents.columns.lead'),
      key: 'lead',
      width: 240,
      render: (_, a) =>
        a.role === 'lead' ? (
          <Flex vertical>
            <span>{a.manager ?? <span className="muted">{t('agents.noLead')}</span>}</span>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('agents.inGroup', { count: groupSize(a) })}
            </Typography.Text>
          </Flex>
        ) : (
          <Select
            size="small"
            value={a.leadId ?? undefined}
            placeholder={t('agents.pickLead')}
            options={leadOptions}
            disabled={a.status === 'blocked'}
            loading={regroup.isPending && regroup.variables.id === a.id}
            onChange={(leadId: string) => regroup.mutate({ id: a.id, leadId })}
            style={{ width: '100%', minWidth: 180 }}
            aria-label={t('agents.columns.lead')}
          />
        ),
    },
    {
      title: t('agents.columns.links'),
      key: 'links',
      align: 'right',
      render: (_, a) => (
        <span
          style={{ whiteSpace: 'nowrap' }}
        >{`${formatNumber(a.links)} · ${formatNumber(a.merchants)}`}</span>
      ),
    },
    {
      title: t('agents.columns.status'),
      dataIndex: 'status',
      render: (s: Agent['status']) => <StatusBadge group="agent" value={s} />,
    },
    {
      key: 'actions',
      align: 'right',
      width: 64,
      render: (_, agent) => {
        const blocking = agent.status === 'active';
        const groupNotEmpty = blocking && agent.role === 'lead' && groupSize(agent) > 0;
        return (
          <RowActions<Command>
            loading={busy(agent)}
            actions={[
              {
                key: 'reset',
                label: t('agents.resetPassword'),
                confirm: {
                  title: t('agents.resetConfirm', { name: agent.name }),
                  description: t('agents.resetHint'),
                },
              },
              ...(agent.role === 'agent'
                ? [
                    {
                      key: 'transfer' as const,
                      label: t('agents.transfer'),
                      disabled: !agent.leadId,
                      confirm: {
                        title: t('agents.transferConfirm', { name: agent.name }),
                        description: t('agents.transferHint'),
                      },
                    },
                  ]
                : []),
              {
                key: 'toggle',
                label: groupNotEmpty
                  ? t('agents.groupNotEmpty')
                  : t(blocking ? 'agents.block' : 'agents.unblock'),
                danger: blocking,
                disabled: groupNotEmpty,
                confirm: {
                  title: t(blocking ? 'agents.blockConfirm' : 'agents.unblockConfirm', { name: agent.name }),
                  description: blocking ? t('agents.blockHint') : undefined,
                },
              },
            ]}
            onSelect={(command) => run(command, agent)}
          />
        );
      },
    },
  ];

  return (
    <>
      <Card
        title={
          <span className="muted" style={{ fontWeight: 400 }}>
            {t('agents.hint')}
          </span>
        }
        styles={{ body: { padding: 0 } }}
      >
        <Table<Agent>
          rowKey="id"
          columns={columns}
          dataSource={query.data}
          loading={query.isFetching && !query.data}
          pagination={false}
          tableLayout="auto"
          scroll={{ x: 980 }}
        />
      </Card>

      <FormDrawer<NewAgent>
        open={creating}
        title={t('agents.create')}
        submitText={t('agents.submit')}
        note={t('agents.createNote')}
        initialValues={{ role: 'agent', region: REGIONS[0] }}
        loading={create.isPending}
        onClose={onCloseCreate}
        onSubmit={(values) =>
          create.mutate(
            { ...values, login: values.login.trim().toLowerCase(), phone: normalizePhone(values.phone) },
            { onSuccess: onCloseCreate },
          )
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
          label={t('agents.login')}
          extra={t('agents.loginHint')}
          rules={[
            { required: true, message: t('ui:form.required') },
            { pattern: LATIN_LOGIN, message: t('agents.loginInvalid') },
            {
              validator: (_, login: string | undefined) =>
                login && agents.some((a) => a.login === login.trim().toLowerCase())
                  ? Promise.reject(new Error(t('agents.loginTaken')))
                  : Promise.resolve(),
            },
          ]}
        >
          <Input maxLength={32} autoComplete="off" spellCheck={false} />
        </Form.Item>
        <PhoneField name="phone" label={t('ui:form.phone')} />
        <Form.Item name="role" label={t('agents.roleLabel')}>
          <Select options={ROLES.map((role) => ({ value: role, label: t(`agents.role.${role}`) }))} />
        </Form.Item>
        <Form.Item noStyle dependencies={['role']}>
          {({ getFieldValue }) =>
            getFieldValue('role') === 'agent' &&
            (leads.length ? (
              <Form.Item
                name="leadId"
                label={t('agents.leadLabel')}
                rules={[{ required: true, message: t('agents.leadRequired') }]}
              >
                <Select placeholder={t('agents.pickLead')} options={leadOptions} />
              </Form.Item>
            ) : (
              <Alert type="warning" showIcon title={t('agents.noLeads')} style={{ marginBottom: 16 }} />
            ))
          }
        </Form.Item>
        <Form.Item name="region" label={t('ui:form.region')}>
          <Select options={REGIONS.map((r) => ({ value: r, label: t(`common:region.${r}`) }))} />
        </Form.Item>
      </FormDrawer>
    </>
  );
}
