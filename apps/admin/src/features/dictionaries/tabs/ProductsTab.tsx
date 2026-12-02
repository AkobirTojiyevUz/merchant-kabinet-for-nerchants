import { useQuery } from '@tanstack/react-query';
import { Card, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { dictionaryQueries } from '../api';
import type { Product } from '../types';

export function ProductsTab() {
  const { t } = useTranslation(['dictionaries', 'common']);
  const query = useQuery(dictionaryQueries.products());

  const describeTerms = ({ baseMonths, extraMonths, ratePercent }: Product) =>
    [
      t('products.months', { months: baseMonths.join('/') }),
      extraMonths.length > 0 && t('products.extra', { months: extraMonths.join(', ') }),
      ratePercent === null ? t('products.noRate') : t('products.rate', { rate: ratePercent }),
    ]
      .filter(Boolean)
      .join(' · ');

  const columns: TableProps<Product>['columns'] = [
    {
      title: t('products.columns.product'),
      dataIndex: 'code',
      render: (code: Product['code']) => <b>{t(`common:product.${code}`)}</b>,
    },
    { title: t('products.columns.terms'), key: 'terms', render: (_, product) => describeTerms(product) },
    {
      title: t('products.columns.attachTo'),
      dataIndex: 'attachTo',
      render: (a: Product['attachTo']) => t(`products.attachTo.${a}`),
    },
    { title: t('products.columns.offer'), dataIndex: 'offerVersion', render: (v: string) => `v${v}` },
    {
      title: t('products.columns.status'),
      dataIndex: 'status',
      render: (s: Product['status']) => <StatusBadge group="product" value={s} />,
    },
  ];

  return (
    <>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Product>
          rowKey="code"
          columns={columns}
          dataSource={query.data}
          loading={query.isFetching}
          pagination={false}
          scroll={{ x: 720 }}
        />
      </Card>
      <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
        {t('products.note')}
      </Typography.Paragraph>
    </>
  );
}
