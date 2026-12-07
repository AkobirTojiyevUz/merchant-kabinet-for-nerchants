import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatInn, formatNumber, PageHeader, useDebounced, useUrlFilters } from '@uzcard/ui';
import { Card, Flex, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { REGIONS, type Channel, type Region } from '@/shared/types/domain';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantQueries } from './api';
import type { MerchantListItem, MerchantStatus } from './types';

const DEFAULT_FILTERS = { search: '', status: '', channel: '', region: '', page: 1, pageSize: 20 };
const CHANNELS: Channel[] = ['agent', 'bank', 'self', 'landing'];
const STATUSES: MerchantStatus[] = ['active', 'blocked'];

const secondary = { fontSize: 12 } as const;

function TerminalsCell({ terminals }: { terminals: MerchantListItem['terminals'] }) {
  const { t } = useTranslation('common');
  const issues = [
    ['pending', terminals.pending, 'info'],
    ['error', terminals.error, 'error'],
    ['rejected', terminals.rejected, 'danger'],
  ] as const;

  return (
    <Flex vertical align="end" gap={4}>
      <span className="mono">
        <b>{terminals.active}</b>
        <span className="muted"> / {terminals.total}</span>
      </span>
      {issues.some(([, count]) => count > 0) && (
        <Flex gap={4} wrap justify="end">
          {issues
            .filter(([, count]) => count > 0)
            .map(([status, count, tone]) => (
              <Pill key={status} tone={tone} plain>
                {`${t(`status.terminal.${status}`)} · ${count}`}
              </Pill>
            ))}
        </Flex>
      )}
    </Flex>
  );
}

export function MerchantsPage() {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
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
      region: (filters.region || undefined) as Region | undefined,
      page: filters.page,
      pageSize: filters.pageSize,
    }),
  );

  /** "All …" + one option per value: the same shape for every filter select. */
  const selectFilter = <V extends string>(
    key: 'status' | 'channel' | 'region',
    values: readonly V[],
    label: (value: V) => string,
  ) => (
    <Select
      value={filters[key]}
      onChange={(value) => setFilters({ [key]: value })}
      style={{ width: 180 }}
      aria-label={t(`list.filters.${key}`)}
      options={[
        { value: '', label: t(`list.filters.${key}`) },
        ...values.map((v) => ({ value: v, label: label(v) })),
      ]}
    />
  );

  const columns: TableProps<MerchantListItem>['columns'] = [
    {
      title: t('list.columns.merchant'),
      key: 'merchant',
      width: 280,
      render: (_, m) => (
        <Flex vertical>
          <Link to={`/merchants/${m.id}`} style={{ fontWeight: 600 }}>
            {m.name}
          </Link>
          <Typography.Text type="secondary" style={secondary}>
            <span className="mono">{t('list.inn', { inn: formatInn(m.inn) })}</span>
            {` · ${t(`common:region.${m.region}`)}`}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('list.columns.channel'),
      key: 'channel',
      render: (_, m) => (
        <Flex vertical>
          <span>{t(`common:channel.${m.binding.channel}`)}</span>
          {m.binding.owner && (
            <Typography.Text type="secondary" style={secondary}>
              {m.binding.owner.name}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: t('list.columns.products'),
      dataIndex: 'products',
      render: (products: MerchantListItem['products']) => (
        <Flex gap={4} wrap>
          {products.map((p) => (
            <Pill key={p} tone={p === 'islamic' ? 'info' : 'neutral'} plain>
              {t(`list.productShort.${p}`)}
            </Pill>
          ))}
        </Flex>
      ),
    },
    {
      title: t('list.columns.terminals'),
      dataIndex: 'terminals',
      align: 'right',
      render: (terminals: MerchantListItem['terminals']) => <TerminalsCell terminals={terminals} />,
    },
    {
      title: t('list.columns.offers'),
      dataIndex: 'unsignedOffers',
      render: (count: number) =>
        count ? (
          <Pill tone="warning" plain>
            {t('list.offersUnsigned', { count })}
          </Pill>
        ) : (
          // only the exceptions are highlighted; a signed row stays quiet
          <Typography.Text type="secondary" aria-label={t('list.offersSigned')}>
            —
          </Typography.Text>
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
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        meta={
          query.data && <Typography.Text type="secondary">{formatNumber(query.data.total)}</Typography.Text>
        }
      />

      <Flex gap={8} wrap>
        <Input
          prefix={<SearchOutlined />}
          placeholder={t('list.search')}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          allowClear
          style={{ width: 280, maxWidth: '100%' }}
        />
        {selectFilter('status', STATUSES, (s) => t(`common:status.merchant.${s}`))}
        {selectFilter('channel', CHANNELS, (c) => t(`common:channel.${c}`))}
        {selectFilter('region', REGIONS, (r) => t(`common:region.${r}`))}
      </Flex>

      <Card styles={{ body: { padding: 0 } }}>
        <Table<MerchantListItem>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          scroll={{ x: 900 }}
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
