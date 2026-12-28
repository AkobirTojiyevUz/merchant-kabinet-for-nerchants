import { PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Caption,
  CellText,
  DataTable,
  EmptyState,
  FilterBar,
  PageHeader,
  useAction,
  useDebounced,
  useListState,
  useUrlFilters,
  ViewTabs,
} from '@uzcard/ui';
import { Button, Flex, Select, type TableProps } from 'antd';
import { useEffect, useMemo, useState } from 'react';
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

const DEFAULTS = { q: '', filter: 'all', city: '', district: '' };

export function BranchesPage() {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const listState = useListState();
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

  // the list comes whole, so the place is filtered here; only places that have branches are offered
  const items = query.data?.items;
  const cities = useMemo(() => [...new Set((items ?? []).flatMap((b) => (b.city ? [b.city] : [])))], [items]);
  const districts = useMemo(
    () => [
      ...new Set((items ?? []).flatMap((b) => (b.city === filters.city && b.district ? [b.district] : []))),
    ],
    [items, filters.city],
  );
  const rows = items?.filter(
    (b) =>
      (!filters.city || b.city === filters.city) &&
      (!filters.city || !filters.district || b.district === filters.district),
  );
  const withChosen = (values: string[], chosen: string) =>
    chosen && !values.includes(chosen) ? [...values, chosen] : values;

  const restore = useAction((id: string) => branchesApi.restore(merchantId, id), {
    invalidate: [branchKeys.all(merchantId)],
    success: t('toast.restored'),
  });

  const openRow = (b: Branch) => {
    if (!b.archived) void navigate(b.id, { state: listState });
  };

  const actions = (b: Branch) =>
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
    );

  const status = (b: Branch) => (
    <Flex vertical gap={4} align="start">
      <StatusBadge group="branch" value={b.publication.state} />
      {labels.reason(b.publication) && <Caption>{labels.reason(b.publication)}</Caption>}
    </Flex>
  );

  // the sticky header fixes the table layout: every column but the branch has a planned width
  const columns: TableProps<Branch>['columns'] = [
    {
      title: t('columns.branch'),
      key: 'branch',
      render: (_, b) => (
        <CellText
          primary={
            b.archived ? (
              <strong>{b.name}</strong>
            ) : (
              <Link
                to={b.id}
                state={listState}
                style={{ fontWeight: 600 }}
                onClick={(e) => e.stopPropagation()}
              >
                {b.name}
              </Link>
            )
          }
          secondary={b.address}
        />
      ),
    },
    // the address under the branch name is enough on a portrait tablet
    {
      title: t('columns.city'),
      key: 'place',
      responsive: ['lg'],
      width: 170,
      render: (_, b) => labels.place(b),
    },
    {
      title: t('columns.hours'),
      align: 'center' as const,
      key: 'hours',
      width: 170,
      render: (_, b) => {
        const lines = labels.hoursList(b.hours);
        return lines.length ? (
          <Flex vertical>
            {lines.map((line) => (
              <span key={line} className="mono">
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
      align: 'center',
      width: 120,
      render: (_, b) => b.terminalIds.length,
    },
    {
      title: t('columns.photos'),
      align: 'center' as const,
      responsive: ['lg'],
      key: 'photos',
      width: 100,
      render: (_, b) => (b.photos.length ? t('photosCount', { count: b.photos.length }) : '—'),
    },
    { title: t('columns.status'), align: 'center', key: 'status', width: 200, render: (_, b) => status(b) },
    {
      key: 'actions',
      align: 'center',
      width: 170,
      className: 'uz-cell--actions',
      render: (_, b) => <div onClick={(e) => e.stopPropagation()}>{actions(b)}</div>,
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
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => void navigate('new', { state: listState })}
            >
              {t('create')}
            </Button>
          </>
        }
      />

      <DataTable<Branch>
        rowKey="id"
        columns={columns}
        rows={rows}
        loading={query.isFetching && !query.data}
        onRowClick={openRow}
        toolbar={
          <>
            <ViewTabs<BranchFilter>
              tabs={BRANCH_FILTERS.map((f) => ({
                key: f,
                label: t(`filter.${f}`),
                count: query.data?.counts[f] ?? 0,
              }))}
              value={filter}
              onChange={(value) => setFilters({ filter: value })}
            />
            <FilterBar search={search} onSearch={setSearch} searchPlaceholder={t('search')}>
              <Select
                aria-label={t('form.city')}
                value={filters.city}
                onChange={(city) => setFilters({ city, district: '' })}
                popupMatchSelectWidth={false}
                options={[
                  { value: '', label: t('allCities') },
                  ...withChosen(cities, filters.city).map((c) => ({ value: c, label: labels.city(c) })),
                ]}
                style={{ width: 180 }}
              />
              <Select
                aria-label={t('form.district')}
                value={filters.city ? filters.district : ''}
                onChange={(district) => setFilters({ district })}
                disabled={!filters.city}
                popupMatchSelectWidth={false}
                options={[
                  { value: '', label: t('allDistricts') },
                  ...withChosen(districts, filters.district).map((d) => ({
                    value: d,
                    label: labels.district(filters.city, d),
                  })),
                ]}
                style={{ width: 190 }}
              />
            </FilterBar>
          </>
        }
        renderMobile={(b) => (
          <Flex vertical gap={10}>
            <CellText strong primary={b.name} secondary={b.address} />
            <Flex justify="space-between" align="start" gap={8} wrap>
              {status(b)}
              <div onClick={(e) => e.stopPropagation()}>{actions(b)}</div>
            </Flex>
          </Flex>
        )}
        empty={
          <EmptyState
            title={t('empty')}
            compact
            action={
              filter === 'all' &&
              !filters.city &&
              !search && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => void navigate('new', { state: listState })}
                >
                  {t('create')}
                </Button>
              )
            }
          />
        }
      />

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
