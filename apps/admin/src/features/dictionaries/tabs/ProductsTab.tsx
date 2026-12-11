import { useQuery } from '@tanstack/react-query';
import { Card, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { Product } from '../types';
import { ConfirmButton, useAction } from '@uzcard/ui';

export function ProductsTab() {
  const { t } = useTranslation(['dictionaries', 'common', 'ui']);
  const { can } = useAuth();
  const query = useQuery(dictionaryQueries.products());
  const storefront = useAction(dictionariesApi.setProductVisible, {
    invalidate: [dictionaryKeys.products(), ['approvals'], ['navigation']],
    success: t('ui:state.sentForApproval'),
  });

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
      key: 'status',
      render: (_, product) =>
        product.pendingApproval ? (
          <Pill tone="warning">{t('products.pending')}</Pill>
        ) : (
          <StatusBadge group="product" value={product.status} />
        ),
    },
    ...(can('offers.publish')
      ? [
          {
            key: 'storefront',
            align: 'right' as const,
            render: (_: unknown, product: Product) => {
              if (product.pendingApproval) return null;
              const hide = product.status === 'published';
              const name = t(`common:product.${product.code}`);
              return (
                <ConfirmButton
                  size="small"
                  danger={hide}
                  confirm={t(hide ? 'products.hideConfirm' : 'products.showConfirm', { name })}
                  description={t('products.approvalHint')}
                  loading={storefront.isPending && storefront.variables.code === product.code}
                  onConfirm={() => storefront.mutate({ code: product.code, visible: !hide })}
                >
                  {t(hide ? 'products.hide' : 'products.show')}
                </ConfirmButton>
              );
            },
          },
        ]
      : []),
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
          scroll={{ x: 820 }}
        />
      </Card>
      <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
        {t('products.note')}
      </Typography.Paragraph>
    </>
  );
}
