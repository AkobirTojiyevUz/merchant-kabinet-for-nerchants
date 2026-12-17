import { PlusOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  LIST_PAGINATION,
  PageHeader,
  TABLE_SCROLL,
  useAction,
  useDebounced,
  useUrlFilters,
} from '@uzcard/ui';
import { Button, Card, Empty, Flex, Input, Segmented, Table, Typography, type TableProps } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { branchesApi, branchKeys, branchQueries } from './api';
import { BranchActions } from './components/BranchActions';
import { ImportModal } from './components/ImportModal';
import { BRANCH_FILTERS, type BranchFilter } from './types';
import { useBranchLabels } from './useBranchLabels';

const DEFAULTS = { q: '', filter: 'all' };

export function BranchesPage() {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const { refreshContext } = useSession();
  const labels = useBranchLabels();
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const [importOpen, setImportOpen] = useState(false);
  const q = useDebounced(search);

  useEffect(() => {
    if (q !== filters.q) setFilters({ q });
  }, [q, filters.q, setFilters]);

  const filter = filters.filter as BranchFilter;
  const query = useQuery(branchQueries.list(merchantId, { q: filters.q || undefined, filter }));

  const restore = useAction((id: string) => branchesApi.restore(merchantId, id), {
    invalidate: [branchKeys.all(merchantId)],
    success: t('toast.restored'),
  });

  const columns: TableProps<Branch>['columns'] = [
    {
      title: t('columns.branch'),
      key: 'branch',
      width: 200,
      render: (_, b) => (
        <Flex vertical>
          {b.archived ? (
            <Typography.Text strong>{b.name}</Typography.Text>
          ) : (
            <Link to={b.id} style={{ fontWeight: 600 }}>
              {b.name}
            </Link>
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {b.address}
          </Typography.Text>
        </Flex>
      ),
    },
    // the address under the branch name is enough on a portrait tablet
    { title: t('columns.city'), key: 'place', responsive: ['lg'], render: (_, b) => labels.place(b) },
    {
      title: t('columns.hours'),
      key: 'hours',
      width: 170,
      render: (_, b) => {
        const lines = labels.hoursList(b.hours);
        return lines.length ? (
          <Flex vertical>
            {lines.map((line) => (
              <span key={line} style={{ whiteSpace: 'nowrap' }}>
                {line}
              </span>
            ))}
          </Flex>
        ) : (
          '—'
        );
      },
    },
    {
      title: t('columns.terminals'),
      responsive: ['lg'],
      key: 'terminals',
      align: 'right',
      render: (_, b) => b.terminalIds.length,
    },
    {
      title: t('columns.photos'),
      responsive: ['lg'],
      key: 'photos',
      render: (_, b) => (b.photos.length ? t('photosCount', { count: b.photos.length }) : '—'),
    },
    {
      title: t('columns.status'),
      key: 'status',
      render: (_, b) => (
        <Flex vertical gap={4} align="start">
          <StatusBadge group="branch" value={b.publication.state} />
          {labels.reason(b.publication) && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {labels.reason(b.publication)}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      key: 'actions',
      align: 'right',
      width: 170,
      render: (_, b) =>
        b.archived ? (
          <Button
            size="small"
            loading={restore.isPending && restore.variables === b.id}
            onClick={() => restore.mutate(b.id, { onSuccess: () => void refreshContext() })}
          >
            {t('restore')}
          </Button>
        ) : (
          <BranchActions
            branch={b}
            others={(query.data?.items ?? []).filter((o) => o.id !== b.id && !o.archived)}
          />
        ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        extra={
          <>
            <Button icon={<UploadOutlined />} onClick={() => setImportOpen(true)}>
              {t('import.open')}
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => void navigate('new')}>
              {t('create')}
            </Button>
          </>
        }
      />

      <Flex gap={12} wrap align="center">
        <Input
          prefix={<SearchOutlined />}
          placeholder={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          style={{ width: 360, maxWidth: '100%' }}
        />
        <Segmented<BranchFilter>
          value={filter}
          onChange={(value) => setFilters({ filter: value })}
          options={BRANCH_FILTERS.map((f) => ({
            value: f,
            label: `${t(`filter.${f}`)} · ${query.data?.counts[f] ?? 0}`,
          }))}
        />
      </Flex>

      <Card styles={{ body: { padding: 0 } }}>
        <Table<Branch>
          rowKey="id"
          columns={columns}
          dataSource={query.data?.items}
          loading={query.isFetching && !query.data}
          pagination={LIST_PAGINATION}
          scroll={TABLE_SCROLL}
          locale={{
            emptyText: (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('empty')}>
                {filter === 'all' && !search && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => void navigate('new')}>
                    {t('create')}
                  </Button>
                )}
              </Empty>
            ),
          }}
        />
      </Card>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
