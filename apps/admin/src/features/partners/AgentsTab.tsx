import { useQuery } from '@tanstack/react-query';
import { Card, Flex, Form, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { REGIONS, type Region } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { partnerKeys, partnerQueries, partnersApi } from './api';
import { FormDrawer } from '@/shared/ui/FormDrawer';
import { PhoneField } from './components/PhoneField';
import type { Agent, NewAgent } from './types';
import { formatNumber, formatPhone, normalizePhone, RowActions, useAction } from '@uzcard/ui';

interface Props {
  creating: boolean;
  onCloseCreate: () => void;
}

export function AgentsTab({ creating, onCloseCreate }: Props) {
  const { t } = useTranslation(['partners', 'common', 'ui']);
  const query = useQuery(partnerQueries.agents());
  const invalidate = [partnerKeys.agents()];

  const create = useAction(partnersApi.createAgent, { invalidate, success: t('agents.created') });
  const transfer = useAction((agent: Agent) => partnersApi.transferLeads(agent.id), {
    success: (_, agent) => t('agents.transferred', { name: agent.name }),
  });
  const toggle = useAction(partnersApi.setAgentStatus, {
    invalidate,
    success: (agent) =>
      t(agent.status === 'blocked' ? 'agents.blocked' : 'agents.unblocked', { name: agent.name }),
  });

  const columns: TableProps<Agent>['columns'] = [
    {
      title: t('agents.columns.agent'),
      key: 'agent',
      render: (_, a) => (
        <Flex vertical>
          <b>{a.name}</b>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatPhone(a.phone)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('agents.columns.region'),
      dataIndex: 'region',
      render: (r: Region) => t(`common:region.${r}`),
    },
    {
      title: t('agents.columns.lead'),
      dataIndex: 'lead',
      render: (lead: string | null) => lead ?? <span className="muted">{t('agents.noLead')}</span>,
    },
    {
      title: t('agents.columns.merchants'),
      dataIndex: 'merchants',
      align: 'right',
      render: (n: number) => formatNumber(n),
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
        return (
          <RowActions
            loading={
              (transfer.isPending && transfer.variables.id === agent.id) ||
              (toggle.isPending && toggle.variables.id === agent.id)
            }
            actions={[
              {
                key: 'transfer',
                label: t('agents.transfer'),
                disabled: !agent.lead,
                confirm: {
                  title: t('agents.transferConfirm', { name: agent.name }),
                  description: t('agents.transferHint'),
                },
              },
              {
                key: 'toggle',
                label: t(blocking ? 'agents.block' : 'agents.unblock'),
                danger: blocking,
                confirm: {
                  title: t(blocking ? 'agents.blockConfirm' : 'agents.unblockConfirm', { name: agent.name }),
                  description: blocking ? t('agents.blockHint') : undefined,
                },
              },
            ]}
            onSelect={(key) =>
              key === 'transfer'
                ? transfer.mutate(agent)
                : toggle.mutate({ id: agent.id, status: blocking ? 'blocked' : 'active' })
            }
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
          loading={query.isFetching}
          pagination={false}
          scroll={{ x: 860 }}
        />
      </Card>

      <FormDrawer<NewAgent>
        open={creating}
        title={t('agents.create')}
        submitText={t('agents.submit')}
        loading={create.isPending}
        onClose={onCloseCreate}
        onSubmit={(values) =>
          create.mutate({ ...values, phone: normalizePhone(values.phone) }, { onSuccess: onCloseCreate })
        }
      >
        <Form.Item
          name="name"
          label={t('ui:form.fullName')}
          rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
        >
          <Input maxLength={80} />
        </Form.Item>
        <PhoneField name="phone" label={t('ui:form.phone')} />
        <Form.Item name="region" label={t('ui:form.region')} initialValue={REGIONS[0]}>
          <Select options={REGIONS.map((r) => ({ value: r, label: t(`common:region.${r}`) }))} />
        </Form.Item>
      </FormDrawer>
    </>
  );
}
