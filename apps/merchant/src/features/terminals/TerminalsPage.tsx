import { RightOutlined, SyncOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Caption,
  CellText,
  DataTable,
  FilterBar,
  formatInn,
  joinMeta,
  PageHeader,
  Panel,
  useAction,
  useUrlFilters,
  ViewTabs,
} from '@uzcard/ui';
import { Button, Flex, Select, type TableProps } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCanConnectProduct } from '@/features/products/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { terminalQueries, terminalsApi } from './api';
import { useTerminalColumns } from './components/columns';
import { NewTerminalsCard, NewTerminalsModal } from './components/NewTerminals';
import { ProductTags } from './components/ProductStatus';
import { RetryActions } from './components/ProductActions';
import { ReviewModal } from './components/ReviewModal';
import { StatesUnknown } from './components/StatesUnknown';
import { TerminalDrawer } from './components/TerminalDrawer';
import { useNewTerminals, useRefreshTerminals, useTerminalRights } from './hooks';
import { useProductName } from './labels';
import { inStatus, type OverallStatus } from './status';
import type { ChangeAction, ChangeRequest, TerminalRow } from './types';

const FILTERS = { q: '', branch: '', status: '', tid: '', new: '' };
const LEGEND = ['active', 'error', 'rejected', 'suspended', 'pending'] as const;
const CHIPS: (OverallStatus | 'all')[] = ['all', ...LEGEND, 'none', 'unknown'];

const matches = (row: TerminalRow, query: string) =>
  !query ||
  [row.tid, row.name, row.mid, row.address, row.branch?.name].some((v) =>
    v?.toLowerCase().includes(query.toLowerCase()),
  );

function Legend() {
  const { t } = useTranslation('terminals');
  return (
    <Flex gap={16} wrap>
      {LEGEND.map((s) => (
        <Flex key={s} gap={8} align="center">
          <StatusBadge group="productStatus" value={s} />
          <Caption>{t(`legend.${s}`)}</Caption>
        </Flex>
      ))}
    </Flex>
  );
}

function BulkBar({
  selected,
  onAction,
  onClear,
}: {
  selected: TerminalRow[];
  onAction: (action: ChangeAction, product: ProductCode) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation(['terminals', 'products']);
  const productName = useProductName();
  const canConnectProduct = useCanConnectProduct();
  const branches = [...new Set(selected.map((r) => r.branch?.shortName ?? t('noBranch')))].join(' · ');
  const actions = PRODUCTS.flatMap((product) =>
    (['connect', 'disable'] as const).map((action) => ({ product, action })),
  );

  return (
    <Panel
      title={t('bulk.selected', { count: selected.length })}
      description={selected.length ? branches : t('bulk.hint')}
      extra={
        <Button type="link" onClick={onClear} disabled={!selected.length}>
          {t('bulk.clear')}
        </Button>
      }
    >
      <Flex gap={8} wrap>
        {actions.map(({ product, action }) => (
          <Button
            key={`${action}-${product}`}
            danger={action === 'disable'}
            type={action === 'connect' && product === 'islamic' ? 'primary' : 'default'}
            disabled={!selected.length || (action === 'connect' && !canConnectProduct(product))}
            onClick={() => onAction(action, product)}
          >
            {t(`bulk.${action}`, { product: productName(product) })}
          </Button>
        ))}
      </Flex>
      {!PRODUCTS.every(canConnectProduct) && <Caption>{t('products:unavailable.category')}</Caption>}
    </Panel>
  );
}

/** Phone row: name and TID, branch and model, then one status per product. */
function TerminalBlock({ row }: { row: TerminalRow }) {
  const { t } = useTranslation('terminals');
  return (
    <Flex vertical gap={10}>
      <CellText
        strong
        primary={row.name ?? <span className="mono">{row.tid}</span>}
        secondary={
          <>
            {row.name && <span className="mono">{row.tid} · </span>}
            {joinMeta(row.branch?.shortName ?? t('noBranch'), row.model, row.acquirerBank)}
          </>
        }
      />
      <ProductTags terminal={row} />
      <RetryActions terminal={row} />
    </Flex>
  );
}

export function TerminalsPage() {
  const { t } = useTranslation(['terminals', 'common']);
  const merchantId = useMerchantId();
  const { membership, access, taxIdType } = useSession();
  const rights = useTerminalRights();
  const refresh = useRefreshTerminals();
  const [filters, setFilters] = useUrlFilters(FILTERS);
  const [bulk, setBulk] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [review, setReview] = useState<ChangeRequest | null>(null);

  const query = useQuery(terminalQueries.list(merchantId));
  const fresh = useNewTerminals(rights.manage);
  const all = useMemo(() => query.data?.items ?? [], [query.data]);
  const branches = useMemo(() => query.data?.branches ?? [], [query.data]);
  const statesUnknown = query.data?.productStatesAvailable === false;
  const selecting = bulk && !statesUnknown;

  const searched = useMemo(
    () => all.filter((r) => matches(r, filters.q) && (!filters.branch || r.branch?.id === filters.branch)),
    [all, filters.q, filters.branch],
  );
  const counts = useMemo(
    () =>
      new Map(
        CHIPS.map((c) => [c, c === 'all' ? searched.length : searched.filter((r) => inStatus(r, c)).length]),
      ),
    [searched],
  );
  const rows = filters.status
    ? searched.filter((r) => inStatus(r, filters.status as OverallStatus))
    : searched;

  const sync = useAction(() => terminalsApi.sync(merchantId), {
    success: ({ found }) => (found ? t('syncFound', { count: found }) : t('syncNone')),
  });

  const open = useCallback((tid: string) => setFilters({ tid }), [setFilters]);
  const columns = useTerminalColumns(open);

  // sticky headers use a fixed table layout, so every column but the widest gets a planned width
  const tableColumns: TableProps<TerminalRow>['columns'] = [
    { ...columns.terminal, width: '30%' },
    { ...columns.branch, width: '26%' },
    {
      ...columns.products,
      render: (_, row) => (
        <Flex vertical gap={8} align="start">
          {columns.products.render(_, row)}
          <RetryActions terminal={row} />
        </Flex>
      ),
    },
    {
      key: 'open',
      align: 'center',
      width: 64,
      className: 'uz-cell--actions',
      render: (_, row) => (
        <Button
          size="small"
          icon={<RightOutlined />}
          aria-label={t('openCard')}
          onClick={(e) => {
            e.stopPropagation();
            open(row.tid);
          }}
        />
      ),
    },
  ];

  const tabs = CHIPS.filter((c) => c === 'all' || c === filters.status || counts.get(c)).map((c) => ({
    key: c,
    label: t(`chip.${c}`),
    count: counts.get(c) ?? 0,
  }));

  return (
    <div className="page">
      <PageHeader
        title={access.scoped ? t('titleScoped') : t('title')}
        description={
          access.scoped
            ? t('subtitleScoped', { branch: membership?.scopeLabel ?? '' })
            : t('subtitle', { context: taxIdType, inn: formatInn(membership?.inn ?? '') })
        }
        extra={
          rights.manage && (
            <>
              {rights.change && !statesUnknown && (
                <Button
                  onClick={() => {
                    setBulk(!bulk);
                    setSelectedKeys([]);
                  }}
                >
                  {bulk ? t('bulkDone') : t('bulkStart')}
                </Button>
              )}
              <Button
                type="primary"
                icon={<SyncOutlined />}
                loading={sync.isPending}
                onClick={() => sync.mutate(undefined, { onSuccess: () => void refresh() })}
              >
                {t('sync')}
              </Button>
            </>
          )
        }
      />

      {statesUnknown && <StatesUnknown />}
      {rights.manage && !!fresh.data?.items.length && (
        <NewTerminalsCard count={fresh.data.items.length} onOpen={() => setFilters({ new: '1' })} />
      )}

      {selecting && (
        <BulkBar
          selected={all.filter((r) => selectedKeys.includes(r.tid))}
          onAction={(action, product) => setReview({ action, product, tids: selectedKeys })}
          onClear={() => setSelectedKeys([])}
        />
      )}

      <DataTable<TerminalRow>
        rowKey="tid"
        columns={tableColumns}
        rows={rows}
        loading={query.isPending}
        empty={t('empty')}
        onRowClick={selecting ? undefined : (row) => open(row.tid)}
        renderMobile={(row) => <TerminalBlock row={row} />}
        rowSelection={
          selecting
            ? { selectedRowKeys: selectedKeys, onChange: (keys) => setSelectedKeys(keys as string[]) }
            : undefined
        }
        toolbar={
          <>
            <ViewTabs
              tabs={tabs}
              value={(filters.status || 'all') as OverallStatus | 'all'}
              onChange={(status) => setFilters({ status: status === 'all' ? '' : status })}
            />
            <FilterBar search={filters.q} onSearch={(q) => setFilters({ q })} searchPlaceholder={t('search')}>
              {branches.length > 1 && (
                <Select
                  value={filters.branch}
                  onChange={(branch) => setFilters({ branch })}
                  style={{ width: 240 }}
                  popupMatchSelectWidth={false}
                  options={[
                    { value: '', label: t('allBranches') },
                    ...branches.map((b) => ({ value: b.id, label: b.name })),
                  ]}
                />
              )}
            </FilterBar>
          </>
        }
      />

      <Legend />

      <TerminalDrawer tid={filters.tid || null} branches={branches} onClose={() => setFilters({ tid: '' })} />
      <NewTerminalsModal
        open={rights.manage && filters.new === '1'}
        branches={branches}
        onClose={() => setFilters({ new: '' })}
      />
      <ReviewModal
        request={review}
        onClose={() => {
          setReview(null);
          setSelectedKeys([]);
        }}
      />
    </div>
  );
}
