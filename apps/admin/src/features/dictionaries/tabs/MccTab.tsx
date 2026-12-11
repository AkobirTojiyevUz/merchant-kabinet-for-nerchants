import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Flex, Form, Input, Row, Table, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { MccEntry } from '../types';
import { ConfirmButton, formatDate, useAction } from '@uzcard/ui';

type NewMcc = Pick<MccEntry, 'code' | 'description'>;

export function MccTab() {
  const { t } = useTranslation(['dictionaries', 'common', 'ui']);
  const { can } = useAuth();
  const [form] = Form.useForm<NewMcc>();
  const query = useQuery(dictionaryQueries.mcc());
  const editable = can('dictionaries.manage');

  const add = useAction(dictionariesApi.addMcc, {
    invalidate: [dictionaryKeys.mcc()],
    success: t('mcc.added'),
  });
  const remove = useAction(dictionariesApi.removeMcc, {
    invalidate: [dictionaryKeys.mcc()],
    success: (_, code) => t('mcc.removed', { code }),
  });
  const toggle = useAction(dictionariesApi.setMccEnabled, {
    invalidate: [dictionaryKeys.mcc()],
    success: (entry) => t(entry.enabled ? 'mcc.enabledToast' : 'mcc.disabledToast', { code: entry.code }),
  });

  const columns: TableProps<MccEntry>['columns'] = [
    {
      title: t('mcc.columns.code'),
      dataIndex: 'code',
      render: (code: string) => <b className="mono">{code}</b>,
    },
    { title: t('mcc.columns.description'), dataIndex: 'description' },
    { title: t('mcc.columns.addedAt'), dataIndex: 'addedAt', render: (d: string) => formatDate(d) },
    {
      title: t('mcc.columns.status'),
      dataIndex: 'enabled',
      render: (enabled: boolean) => (
        <Pill tone={enabled ? 'success' : 'neutral'}>{t(enabled ? 'mcc.active' : 'mcc.inactive')}</Pill>
      ),
    },
    ...(editable
      ? [
          {
            key: 'actions',
            align: 'right' as const,
            render: (_: unknown, entry: MccEntry) => (
              <Flex gap={8} justify="flex-end" wrap>
                <Button
                  size="small"
                  loading={toggle.isPending && toggle.variables.code === entry.code}
                  onClick={() => toggle.mutate({ code: entry.code, enabled: !entry.enabled })}
                >
                  {t(entry.enabled ? 'mcc.disable' : 'mcc.enable')}
                </Button>
                <ConfirmButton
                  size="small"
                  danger
                  confirm={t('mcc.removeConfirm', { code: entry.code })}
                  description={t('mcc.removeHint')}
                  loading={remove.isPending && remove.variables === entry.code}
                  onConfirm={() => remove.mutate(entry.code)}
                >
                  {t('ui:actions.delete')}
                </ConfirmButton>
              </Flex>
            ),
          },
        ]
      : []),
  ];

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={editable ? 16 : 24}>
        <Card styles={{ body: { padding: 0 } }}>
          <Table<MccEntry>
            rowKey="code"
            columns={columns}
            dataSource={query.data}
            loading={query.isFetching}
            pagination={false}
            scroll={{ x: 680 }}
          />
        </Card>
      </Col>
      {editable && (
        <Col xs={24} xl={8}>
          <Card title={t('mcc.addTitle')}>
            <Form<NewMcc>
              form={form}
              layout="vertical"
              requiredMark={false}
              onFinish={(values) => add.mutate(values, { onSuccess: () => form.resetFields() })}
            >
              <Form.Item
                name="code"
                label={t('mcc.code')}
                normalize={(value: string) => value.replace(/\D/g, '').slice(0, 4)}
                rules={[
                  { required: true, len: 4, message: t('mcc.codeInvalid') },
                  {
                    validator: (_, code: string) =>
                      query.data?.some((m) => m.code === code)
                        ? Promise.reject(new Error(t('mcc.duplicate')))
                        : Promise.resolve(),
                  },
                ]}
              >
                <Input inputMode="numeric" className="mono" />
              </Form.Item>
              <Form.Item
                name="description"
                label={t('mcc.description')}
                rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
              >
                <Input maxLength={120} />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={add.isPending}>
                {t('ui:actions.add')}
              </Button>
            </Form>
          </Card>
        </Col>
      )}
    </Row>
  );
}
