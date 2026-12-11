import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  formatInn,
  formatNumber,
  PageHeader,
  useDebounced,
  useLocalizedName,
  useUrlFilters,
} from '@uzcard/ui';
import { Card, Flex, Input, Select, Table, Typography, type TableProps } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { REGIONS, type Channel, type Region } from '@/shared/types/domain';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantQueries } from './api';
import { MERCHANT_STAGES, type MerchantRow, type MerchantStatus } from './types';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  channel: '',
  region: '',
  group: '',
  category: '',
  page: 1,
  pageSize: 20,
};
const CHANNELS: Channel[] = ['agent', 'bank', 'self', 'landing'];
const STATUSES: MerchantStatus[] = ['active', 'blocked'];

const secondary = { fontSize: 12 } as const;
const connected = (row: MerchantRow) =>
  MERCHANT_STAGES.indexOf(row.stage) >= MERCHANT_STAGES.indexOf('connected');

function TerminalsCell({ terminals }: { terminals: MerchantRow['terminals'] }) {
  const { t } = useTranslation('common');
  const issues = [
    ['not_connected', terminals.notConnected, 'neutral'],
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

function CategoryFilters({
  group,
  category,
  onChange,
}: {
  group: string;
  category: string;
  onChange: (patch: { group?: string; category?: string }) => void;
}) {
  const { t } = useTranslation('merchants');
  const localized = useLocalizedName();
  const { data: groups = [] } = useQuery(merchantQueries.categories());
  const subcategories = groups.find((g) => g.key === group)?.subcategories ?? [];

  return (
    <>
      <Select
        value={group}
        onChange={(value) => onChange({ group: value, category: '' })}
        showSearch={{ optionFilterProp: 'label' }}
        style={{ width: 220 }}
        aria-label={t('list.filters.group')}
        popupMatchSelectWidth={false}
        options={[
          { value: '', label: t('list.filters.group') },
          ...groups.map((g) => ({ value: g.key, label: localized(g.name) })),
        ]}
      />
      {group && (
        <Select
          value={category}
          onChange={(value) => onChange({ category: value })}
          showSearch={{ optionFilterProp: 'label' }}
          style={{ width: 220 }}
          aria-label={t('list.filters.category')}
          popupMatchSelectWidth={false}
          options={[
            { value: '', label: t('list.filters.category') },
            ...subcategories.map((s) => ({ value: s.key, label: localized(s.name) })),
          ]}
        />
      )}
    </>
  );
}

export function MerchantsPage() {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const localized = useLocalizedName();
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
      group: filters.group || undefined,
      category: filters.category || undefined,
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
      style={{ width: 170 }}
      aria-label={t(`list.filters.${key}`)}
      options={[
        { value: '', label: t(`list.filters.${key}`) },
        ...values.map((v) => ({ value: v, label: label(v) })),
      ]}
    />
  );

  const columns: TableProps<MerchantRow>['columns'] = [
    {
      title: t('list.columns.merchant'),
      key: 'merchant',
      width: 260,
      render: (_, m) => (
        <Flex vertical>
          <Link to={`/merchants/${m.id}`} style={{ fontWeight: 600 }}>
            {m.name}
          </Link>
          <Typography.Text type="secondary" style={secondary}>
            {t('list.brandInn', { brand: m.brand, inn: formatInn(m.inn) })}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('list.columns.category'),
      key: 'category',
      width: 220,
      render: (_, m) =>
        m.categoryName ? (
          <Flex vertical>
            <span>{localized(m.categoryName.group)}</span>
            <Typography.Text type="secondary" style={secondary}>
              {localized(m.categoryName.subcategory)}
            </Typography.Text>
          </Flex>
        ) : (
          '—'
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
      title: t('list.columns.branches'),
      key: 'branches',
      align: 'right',
      render: (_, m) =>
        m.branches ? (
          <Flex vertical align="end">
            <span className="mono">{m.branches}</span>
            {m.branchesByAgent && (
              <Typography.Text type="secondary" style={secondary}>
                {t('list.byAgent')}
              </Typography.Text>
            )}
          </Flex>
        ) : (
          <Pill tone="warning" plain>
            {t('list.noBranches')}
          </Pill>
        ),
    },
    {
      title: t('list.columns.terminals'),
      dataIndex: 'terminals',
      align: 'right',
      render: (terminals: MerchantRow['terminals']) => <TerminalsCell terminals={terminals} />,
    },
    {
      title: t('list.columns.offers'),
      key: 'offers',
      render: (_, m) =>
        m.unsignedOffers ? (
          <Pill tone="warning" plain>
            {t('list.offersUnsigned', { count: m.unsignedOffers })}
          </Pill>
        ) : connected(m) ? (
          // only the exceptions are highlighted; a fully signed row stays quiet
          <Typography.Text type="secondary" aria-label={t('list.offersSigned')}>
            —
          </Typography.Text>
        ) : (
          <Typography.Text type="secondary" style={secondary}>
            {t('list.platformOnly')}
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
          style={{ width: 260, maxWidth: '100%' }}
        />
        <CategoryFilters group={filters.group} category={filters.category} onChange={setFilters} />
        {selectFilter('status', STATUSES, (s) => t(`common:status.merchant.${s}`))}
        {selectFilter('channel', CHANNELS, (c) => t(`common:channel.${c}`))}
        {selectFilter('region', REGIONS, (r) => t(`common:region.${r}`))}
      </Flex>

      <Card styles={{ body: { padding: 0 } }}>
        <Table<MerchantRow>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching}
          scroll={{ x: 1100 }}
          locale={{ emptyText: t('list.empty') }}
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
