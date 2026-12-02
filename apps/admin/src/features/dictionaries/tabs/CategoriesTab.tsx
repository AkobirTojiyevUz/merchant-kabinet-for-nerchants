import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Form, Input, Table, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { LocalizedText, MerchantCategory } from '../types';
import { ConfirmButton, formatNumber, useAction } from '@uzcard/ui';

const LANGS = ['ru', 'uz'] as const;

export function CategoriesTab() {
  const { t, i18n } = useTranslation(['dictionaries', 'common', 'ui']);
  const { can } = useAuth();
  const [form] = Form.useForm<LocalizedText>();
  const query = useQuery(dictionaryQueries.categories());
  const editable = can('dictionaries.manage');

  const add = useAction(dictionariesApi.addCategory, {
    invalidate: [dictionaryKeys.categories()],
    success: t('categories.added'),
  });
  const remove = useAction(dictionariesApi.removeCategory, {
    invalidate: [dictionaryKeys.categories()],
    success: t('categories.removed'),
  });

  const columns: TableProps<MerchantCategory>['columns'] = [
    ...LANGS.map((lang) => ({
      title: t(`categories.columns.${lang}`),
      key: lang,
      render: (_: unknown, c: MerchantCategory) => c.name[lang],
    })),
    {
      title: t('categories.columns.merchants'),
      dataIndex: 'merchants',
      align: 'right',
      render: (n: number) => formatNumber(n),
    },
    ...(editable
      ? [
          {
            key: 'remove',
            align: 'right' as const,
            render: (_: unknown, c: MerchantCategory) => (
              <ConfirmButton
                size="small"
                danger
                disabled={c.merchants > 0}
                title={c.merchants > 0 ? t('categories.inUse') : undefined}
                confirm={t('categories.removeConfirm', {
                  name: c.name[i18n.language === 'uz' ? 'uz' : 'ru'],
                })}
                loading={remove.isPending && remove.variables === c.id}
                onConfirm={() => remove.mutate(c.id)}
              >
                {t('ui:actions.delete')}
              </ConfirmButton>
            ),
          },
        ]
      : []),
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      {editable && (
        <Form<LocalizedText>
          form={form}
          layout="inline"
          requiredMark={false}
          onFinish={(name) => add.mutate(name, { onSuccess: () => form.resetFields() })}
          style={{ padding: 16, borderBottom: '1px solid var(--uz-color-border-secondary)' }}
        >
          <Flex gap={8} wrap style={{ width: '100%' }}>
            {LANGS.map((lang) => (
              <Form.Item
                key={lang}
                name={lang}
                rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
                style={{ flex: '1 1 220px', margin: 0 }}
              >
                <Input
                  placeholder={t(lang === 'ru' ? 'categories.nameRu' : 'categories.nameUz')}
                  maxLength={60}
                />
              </Form.Item>
            ))}
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={add.isPending}>
              {t('ui:actions.add')}
            </Button>
          </Flex>
        </Form>
      )}
      <Table<MerchantCategory>
        rowKey="id"
        columns={columns}
        dataSource={query.data}
        loading={query.isFetching}
        pagination={false}
        scroll={{ x: 560 }}
      />
    </Card>
  );
}
