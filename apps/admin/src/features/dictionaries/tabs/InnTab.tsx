import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Flex, Form, Input, Row, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { InnStopEntry } from '../types';
import { ConfirmButton, formatDate, useAction } from '@uzcard/ui';

type NewInn = Pick<InnStopEntry, 'inn' | 'reason'>;

/** 305000000 → «305 000 000» */
const formatInn = (inn: string) => inn.replace(/(\d{3})(?=\d)/g, '$1 ');

export function InnTab() {
  const { t } = useTranslation(['dictionaries', 'ui']);
  const { can } = useAuth();
  const [form] = Form.useForm<NewInn>();
  const query = useQuery(dictionaryQueries.inn());
  const editable = can('dictionaries.manage');

  const add = useAction(dictionariesApi.addInn, {
    invalidate: [dictionaryKeys.inn()],
    success: t('inn.added'),
  });
  const remove = useAction(dictionariesApi.removeInn, {
    invalidate: [dictionaryKeys.inn()],
    success: t('inn.removed'),
  });

  const columns: TableProps<InnStopEntry>['columns'] = [
    {
      title: t('inn.columns.inn'),
      dataIndex: 'inn',
      render: (inn: string) => (
        <b className="mono" style={{ whiteSpace: 'nowrap' }}>
          {formatInn(inn)}
        </b>
      ),
    },
    { title: t('inn.columns.reason'), dataIndex: 'reason' },
    { title: t('inn.columns.addedAt'), dataIndex: 'addedAt', render: (d: string) => formatDate(d) },
    ...(editable
      ? [
          {
            key: 'remove',
            align: 'right' as const,
            render: (_: unknown, entry: InnStopEntry) => (
              <ConfirmButton
                size="small"
                danger
                confirm={t('inn.removeConfirm', { inn: formatInn(entry.inn) })}
                description={t('inn.removeHint')}
                loading={remove.isPending && remove.variables === entry.inn}
                onConfirm={() => remove.mutate(entry.inn)}
              >
                {t('inn.remove')}
              </ConfirmButton>
            ),
          },
        ]
      : []),
  ];

  return (
    <Flex vertical gap={12}>
      <Row gutter={[16, 16]} align="top">
        <Col xs={24} xl={editable ? 16 : 24}>
          <Card styles={{ body: { padding: 0 } }}>
            <Table<InnStopEntry>
              rowKey="inn"
              columns={columns}
              dataSource={query.data}
              loading={query.isFetching}
              pagination={false}
              scroll={{ x: 560 }}
              locale={{ emptyText: t('inn.empty') }}
            />
          </Card>
        </Col>
        {editable && (
          <Col xs={24} xl={8}>
            <Card title={t('inn.addTitle')}>
              <Form<NewInn>
                form={form}
                layout="vertical"
                requiredMark={false}
                onFinish={(values) => add.mutate(values, { onSuccess: () => form.resetFields() })}
              >
                <Form.Item
                  name="inn"
                  label={t('inn.inn')}
                  normalize={(value: string) => value.replace(/\D/g, '').slice(0, 9)}
                  rules={[
                    { required: true, len: 9, message: t('inn.innInvalid') },
                    {
                      validator: (_, inn: string) =>
                        query.data?.some((e) => e.inn === inn)
                          ? Promise.reject(new Error(t('inn.duplicate')))
                          : Promise.resolve(),
                    },
                  ]}
                >
                  <Input inputMode="numeric" className="mono" placeholder={t('inn.innPlaceholder')} />
                </Form.Item>
                <Form.Item
                  name="reason"
                  label={t('inn.reason')}
                  extra={t('inn.reasonHint')}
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
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('inn.note')}
      </Typography.Text>
    </Flex>
  );
}
