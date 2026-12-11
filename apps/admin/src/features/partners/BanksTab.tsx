import { useQuery } from '@tanstack/react-query';
import { Card, Flex, Form, Input, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { partnerKeys, partnerQueries, partnersApi } from './api';
import { FormDrawer } from '@/shared/ui/FormDrawer';
import { PhoneField } from './components/PhoneField';
import type { Bank, NewBank } from './types';
import { ConfirmButton, FileField, formatNumber, formatPhone, normalizePhone, useAction } from '@uzcard/ui';

interface Props {
  creating: boolean;
  onCloseCreate: () => void;
}

export function BanksTab({ creating, onCloseCreate }: Props) {
  const { t } = useTranslation(['partners', 'common', 'ui']);
  const query = useQuery(partnerQueries.banks());
  const create = useAction(partnersApi.createBank, {
    invalidate: [partnerKeys.banks()],
    success: t('banks.created'),
  });
  const block = useAction(partnersApi.setBankBlocked, {
    invalidate: [partnerKeys.banks(), ['approvals'], ['navigation']],
    success: t('ui:state.sentForApproval'),
  });

  const columns: TableProps<Bank>['columns'] = [
    { title: t('banks.columns.bank'), dataIndex: 'name', render: (name: string) => <b>{name}</b> },
    {
      title: t('banks.columns.branches'),
      dataIndex: 'branches',
      align: 'right',
      render: (n: number) => formatNumber(n),
    },
    {
      title: t('banks.columns.admin'),
      dataIndex: 'admin',
      render: (admin: Bank['admin']) => (
        <Flex vertical>
          {admin.name ?? <span className="muted">{t('banks.adminInvited')}</span>}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {formatPhone(admin.phone)}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('banks.columns.merchants'),
      dataIndex: 'merchants',
      align: 'right',
      render: (n: number) => formatNumber(n),
    },
    {
      title: t('banks.columns.status'),
      key: 'status',
      render: (_, bank) =>
        bank.pendingApproval ? (
          <Pill tone="warning">{t('banks.pending')}</Pill>
        ) : (
          <StatusBadge group="bank" value={bank.status} />
        ),
    },
    {
      title: t('banks.columns.requests'),
      dataIndex: 'openRequests',
      render: (count: number) =>
        count ? <Link to="/approvals">{t('banks.requests', { count })}</Link> : '—',
    },
    {
      key: 'block',
      align: 'right',
      render: (_, bank) => {
        if (bank.pendingApproval) return null;
        const blocking = bank.status !== 'blocked';
        return (
          <ConfirmButton
            size="small"
            danger={blocking}
            confirm={t(blocking ? 'banks.blockConfirm' : 'banks.unblockConfirm', { name: bank.name })}
            description={t(blocking ? 'banks.blockHint' : 'banks.unblockHint')}
            loading={block.isPending && block.variables.id === bank.id}
            onConfirm={() => block.mutate({ id: bank.id, blocked: blocking })}
          >
            {t(blocking ? 'banks.block' : 'banks.unblock')}
          </ConfirmButton>
        );
      },
    },
  ];

  return (
    <>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Bank>
          rowKey="id"
          columns={columns}
          dataSource={query.data}
          loading={query.isFetching}
          pagination={false}
          tableLayout="auto"
          scroll={{ x: 900 }}
        />
      </Card>

      <FormDrawer<NewBank>
        open={creating}
        title={t('banks.create')}
        submitText={t('banks.submit')}
        note={t('banks.adminNote')}
        loading={create.isPending}
        onClose={onCloseCreate}
        onSubmit={(values) =>
          create.mutate(
            { ...values, adminPhone: normalizePhone(values.adminPhone) },
            { onSuccess: onCloseCreate },
          )
        }
      >
        <Form.Item
          name="name"
          label={t('banks.name')}
          rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
        >
          <Input maxLength={80} />
        </Form.Item>
        <Form.Item
          name="branchesFile"
          label={t('banks.branchesFile')}
          extra={t('banks.branchesHint')}
          rules={[{ required: true, message: t('banks.fileRequired') }]}
        >
          <FileField
            accept=".xlsx,.csv"
            maxSizeMb={5}
            tooLargeText={t('banks.fileTooLarge')}
            buttonText={t('banks.pickFile')}
          />
        </Form.Item>
        <PhoneField name="adminPhone" label={t('banks.adminPhone')} />
      </FormDrawer>
    </>
  );
}
