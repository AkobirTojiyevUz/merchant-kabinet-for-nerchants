import { RightOutlined, SearchOutlined, SyncOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  formatInn,
  joinMeta,
  LIST_PAGINATION,
  PageHeader,
  TABLE_SCROLL,
  useAction,
  useUrlFilters,
} from '@uzcard/ui';
import {
  Button,
  Card,
  Flex,
  Grid,
  Input,
  List,
  Segmented,
  Select,
  Table,
  Typography,
  type TableProps,
} from 'antd';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { terminalQueries, terminalsApi } from './api';
import { useTerminalColumns } from './components/columns';
import { NewTerminalsCard, NewTerminalsModal } from './components/NewTerminals';
import { ProductStatus } from './components/ProductStatus';
import { RetryActions } from './components/ProductActions';
import { ReviewModal } from './components/ReviewModal';
import { StatesUnknown } from './components/StatesUnknown';
import { TerminalDrawer } from './components/TerminalDrawer';
import { useNewTerminals, useRefreshTerminals, useTerminalRights } from './hooks';
import { useProductName } from './labels';
import { overallStatus, type OverallStatus } from './status';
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
    <Flex gap={12} wrap style={{ fontSize: 12 }}>
      {LEGEND.map((s) => (
        <Flex key={s} gap={6} align="center">
          <StatusBadge group="productStatus" value={s} />
          <span className="muted">{t(`legend.${s}`)}</span>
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
  const { t } = useTranslation('terminals');
  const productName = useProductName();
  const branches = [...new Set(selected.map((r) => r.branch?.shortName ?? t('noBranch')))].join(' · ');
  const actions = PRODUCTS.flatMap((product) =>
    (['connect', 'disable'] as const).map((action) => ({ product, action })),
  );

  return (
    <Card size="small">
      <Flex gap={12} align="center" wrap>
        <Flex vertical style={{ flex: 1, minWidth: 220 }}>
          <Typography.Text strong>{t('bulk.selected', { count: selected.length })}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {selected.length ? branches : t('bulk.hint')}
          </Typography.Text>
        </Flex>
        {actions.map(({ product, action }) => (
          <Button
            key={`${action}-${product}`}
            size="small"
            danger={action === 'disable'}
            type={action === 'connect' && product === 'islamic' ? 'primary' : 'default'}
            disabled={!selected.length}
            onClick={() => onAction(action, product)}
          >
            {t(`bulk.${action}`, { product: productName(product) })}
          </Button>
        ))}
        <Button size="small" type="link" onClick={onClear}>
          {t('bulk.clear')}
        </Button>
      </Flex>
    </Card>
  );
}

export function TerminalsPage() {
  const { t } = useTranslation(['terminals', 'common']);
  const merchantId = useMerchantId();
  const { membership, access } = useSession();
  const rights = useTerminalRights();
  const screens = Grid.useBreakpoint();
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

  const searched = useMemo(
    () => all.filter((r) => matches(r, filters.q) && (!filters.branch || r.branch?.id === filters.branch)),
    [all, filters.q, filters.branch],
  );
  const counts = useMemo(() => {
    const map = new Map<string, number>([['all', searched.length]]);
    searched.forEach((r) => map.set(overallStatus(r), (map.get(overallStatus(r)) ?? 0) + 1));
    return map;
  }, [searched]);
  const rows = filters.status ? searched.filter((r) => overallStatus(r) === filters.status) : searched;

  const sync = useAction(() => terminalsApi.sync(merchantId), {
    success: ({ found }) => (found ? t('syncFound', { count: found }) : t('syncNone')),
  });

  const open = useCallback((tid: string) => setFilters({ tid }), [setFilters]);
  const columns = useTerminalColumns(open);

  const tableColumns: TableProps<TerminalRow>['columns'] = [
    columns.terminal,
    columns.branch,
    columns.products,
    {
      key: 'actions',
      align: 'right',
      render: (_, row) => (
        <Flex gap={6} justify="flex-end" align="center">
          <RetryActions terminal={row} />
          <Button
            type="text"
            icon={<RightOutlined />}
            aria-label={t('openCard')}
            onClick={() => open(row.tid)}
          />
        </Flex>
      ),
    },
  ];

  const chipOptions = CHIPS.filter((c) => c === 'all' || c === filters.status || counts.get(c)).map((c) => ({
    value: c,
    label: `${t(`chip.${c}`)} ${counts.get(c) ?? 0}`,
  }));

  return (
    <div className="page">
      <PageHeader
        title={access.scoped ? t('titleScoped') : t('title')}
        description={
          access.scoped
            ? t('subtitleScoped', { branch: membership?.scopeLabel ?? '' })
            : t('subtitle', { inn: formatInn(membership?.inn ?? '') })
        }
        extra={
          rights.manage && (
            <>
              <Button
                icon={<SyncOutlined />}
                loading={sync.isPending}
                onClick={() => sync.mutate(undefined, { onSuccess: () => void refresh() })}
              >
                {t('sync')}
              </Button>
              {rights.change && !statesUnknown && (
                <Button
                  type={bulk ? 'primary' : 'default'}
                  onClick={() => {
                    setBulk(!bulk);
                    setSelectedKeys([]);
                  }}
                >
                  {bulk ? t('bulkDone') : t('bulkStart')}
                </Button>
              )}
            </>
          )
        }
      />

      {statesUnknown && <StatesUnknown />}
      {!!fresh.data?.items.length && (
        <NewTerminalsCard count={fresh.data.items.length} onOpen={() => setFilters({ new: '1' })} />
      )}

      <Flex gap={8} wrap>
        <Input
          prefix={<SearchOutlined />}
          placeholder={t('search')}
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value })}
          allowClear
          style={{ width: 320, maxWidth: '100%' }}
        />
        {branches.length > 1 && (
          <Select
            value={filters.branch}
            onChange={(branch) => setFilters({ branch })}
            style={{ width: 240, maxWidth: '100%' }}
            options={[
              { value: '', label: t('allBranches') },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        )}
      </Flex>
      <Segmented
        value={filters.status || 'all'}
        onChange={(status) => setFilters({ status: status === 'all' ? '' : status })}
        options={chipOptions}
        style={{ alignSelf: 'flex-start', maxWidth: '100%', overflowX: 'auto' }}
      />

      {bulk && !statesUnknown && (
        <BulkBar
          selected={all.filter((r) => selectedKeys.includes(r.tid))}
          onAction={(action, product) => setReview({ action, product, tids: selectedKeys })}
          onClear={() => setSelectedKeys([])}
        />
      )}

      {screens.md ? (
        <Card styles={{ body: { padding: 0 } }}>
          <Table<TerminalRow>
            rowKey="tid"
            columns={tableColumns}
            dataSource={rows}
            loading={query.isPending}
            pagination={LIST_PAGINATION}
            scroll={TABLE_SCROLL}
            locale={{ emptyText: t('empty') }}
            rowSelection={
              bulk && !statesUnknown
                ? { selectedRowKeys: selectedKeys, onChange: (keys) => setSelectedKeys(keys as string[]) }
                : undefined
            }
          />
        </Card>
      ) : (
        <List
          loading={query.isPending}
          dataSource={rows}
          pagination={LIST_PAGINATION}
          locale={{ emptyText: t('empty') }}
          renderItem={(row) => (
            <Card size="small" style={{ marginBottom: 8 }} onClick={() => open(row.tid)} hoverable>
              <Flex vertical gap={8}>
                <Typography.Text strong style={{ fontSize: 16 }}>
                  {row.name ?? <span className="mono">{row.tid}</span>}
                  {row.name && (
                    <span className="mono muted" style={{ fontWeight: 400, fontSize: 13 }}>
                      {' '}
                      {row.tid}
                    </span>
                  )}
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {joinMeta(row.branch?.shortName ?? t('noBranch'), row.model, row.acquirerBank)}
                </Typography.Text>
                <Flex gap={16} wrap>
                  {PRODUCTS.map((p) => (
                    <ProductStatus key={p} terminal={row} product={p} withReason={false} />
                  ))}
                </Flex>
                <div onClick={(e) => e.stopPropagation()}>
                  <RetryActions terminal={row} />
                </div>
              </Flex>
            </Card>
          )}
        />
      )}

      <Legend />

      <TerminalDrawer tid={filters.tid || null} branches={branches} onClose={() => setFilters({ tid: '' })} />
      <NewTerminalsModal
        open={filters.new === '1'}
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
