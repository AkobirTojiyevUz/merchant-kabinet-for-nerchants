import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Card, Flex, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Channel } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantQueries } from './api';
import { useBindingLabel } from './labels';
import type { MerchantListItem, MerchantStatus } from './types';
import { formatInn, PageHeader, useDebounced, useUrlFilters } from '@uzcard/ui';

const DEFAULT_FILTERS = { search: '', status: '', channel: '', page: 1, pageSize: 20 };
const CHANNELS: Channel[] = ['agent', 'bank', 'self', 'landing'];
const STATUSES: MerchantStatus[] = ['active', 'blocked'];

export function MerchantsPage() {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const bindingLabel = useBindingLabel();
  const [filters, setFilters] = useUrlFilters(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState(filters.search);
  const search = useDebounced(searchInput);

  useEffect(() => {
    if (search !== filters.search) setFilters({ search });
  }, [search, filters.search, setFilters]);

  const query = useQuery(
    merchantQueries.list({
      search: filters.search || undefined,
      status: (filters.status || undefined) as MerchantStatus | undefined,
      channel: (filters.channel || undefined) as Channel | undefined,
      page: filters.page,
      pageSize: filters.pageSize,
    }),
  );

  const columns: TableProps<MerchantListItem>['columns'] = [
    {
      title: t('list.columns.merchant'),
      key: 'merchant',
      render: (_, m) => (
        <Flex vertical>
          <Link to={`/merchants/${m.id}`} style={{ fontWeight: 600 }}>
            {m.name}
          </Link>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t('list.inn', { inn: formatInn(m.inn) })}
          </Typography.Text>
        </Flex>
      ),
    },
    { title: t('list.columns.channel'), key: 'channel', render: (_, m) => bindingLabel(m.binding) },
    {
      title: t('list.columns.products'),
      dataIndex: 'products',
      render: (products: MerchantListItem['products']) =>
        products.map((p) => t(`common:product.${p}`)).join(', '),
    },
    {
      title: t('list.columns.terminals'),
      dataIndex: 'terminals',
      render: ({ total, active, error, rejected }: MerchantListItem['terminals']) =>
        error || rejected
          ? t('list.terminalsSummary', { active, error, rejected })
          : t('list.terminalsAllActive', { active, total }),
    },
    {
      title: t('list.columns.offers'),
      dataIndex: 'unsignedOffers',
      render: (count: number) =>
        count ? (
          <Typography.Text type="warning">{t('list.offersUnsigned', { count })}</Typography.Text>
        ) : (
          t('list.offersSigned')
        ),
    },
    {
      title: t('list.columns.status'),
      dataIndex: 'status',
      render: (status: MerchantStatus) => <StatusBadge group="merchant" value={status} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader title={t('list.title')} />

      <Flex gap={8} wrap>
        <Input
          prefix={<SearchOutlined />}
          placeholder={t('list.search')}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          allowClear
          style={{ width: 280 }}
        />
        <Select
          value={filters.status}
          onChange={(status) => setFilters({ status })}
          style={{ width: 180 }}
          options={[
            { value: '', label: t('list.allStatuses') },
            ...STATUSES.map((s) => ({ value: s, label: t(`common:status.merchant.${s}`) })),
          ]}
        />
        <Select
          value={filters.channel}
          onChange={(channel) => setFilters({ channel })}
          style={{ width: 180 }}
          options={[
            { value: '', label: t('list.allChannels') },
            ...CHANNELS.map((c) => ({ value: c, label: t(`common:channel.${c}`) })),
          ]}
        />
      </Flex>

      <Card styles={{ body: { padding: 0 } }}>
        <Table<MerchantListItem>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          scroll={{ x: 960 }}
          pagination={{
            current: filters.page,
            pageSize: filters.pageSize,
            total: query.data?.total,
            showSizeChanger: true,
            showTotal: (count) => t('ui:pagination.total', { count }),
            onChange: (page, pageSize) => setFilters({ page, pageSize }),
          }}
        />
      </Card>
    </div>
  );
}
