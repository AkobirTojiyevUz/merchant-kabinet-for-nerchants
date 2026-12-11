import { InfoCircleOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  CATEGORY_ACCEPTANCE,
  CategoryPolicy,
  formatNumber,
  RowActions,
  useAction,
  useLocalizedName,
  type CategoryAcceptance,
} from '@uzcard/ui';
import {
  Button,
  Card,
  Flex,
  Input,
  Segmented,
  Select,
  Table,
  Tooltip,
  Typography,
  type TableProps,
} from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { CategoryGroupRow, CategoryRow } from '../types';
import { CategoryDrawer, type CategoryDrawerState } from './CategoryDrawer';

/** A table row: the subcategory, its group and how many rows the group cell spans (0 — hidden). */
type Row = CategoryRow & { group: CategoryGroupRow; span: number };

const matches = (row: CategoryRow, needle: string) =>
  [row.name.ru, row.name.uz, row.mcc, row.key, row.code, row.examples].some((v) =>
    v.toLowerCase().includes(needle),
  );

/** Flattens the groups after filtering; the first row of each group carries the group cell. */
function toRows(groups: CategoryGroupRow[], keep: (row: CategoryRow) => boolean): Row[] {
  return groups.flatMap((group) => {
    const kept = group.subcategories.filter(keep);
    return kept.map((s, i) => ({ ...s, group, span: i === 0 ? kept.length : 0 }));
  });
}

export function CategoriesTab() {
  const { t } = useTranslation(['dictionaries', 'ui']);
  const { can } = useAuth();
  const localized = useLocalizedName();
  const editable = can('dictionaries.manage');
  const query = useQuery(dictionaryQueries.categories());
  const groups = useMemo(() => query.data ?? [], [query.data]);

  const [search, setSearch] = useState('');
  const [groupKey, setGroupKey] = useState('');
  const [acceptance, setAcceptance] = useState<CategoryAcceptance | ''>('');
  const [drawer, setDrawer] = useState<CategoryDrawerState>(null);

  const remove = useAction(dictionariesApi.removeCategory, {
    invalidate: [dictionaryKeys.categories()],
    success: t('categories.removed'),
  });
  const visibility = useAction(dictionariesApi.setCategoryHidden, {
    invalidate: [dictionaryKeys.categories()],
    success: (row) => t(row.hidden ? 'categories.hidden' : 'categories.shown'),
  });

  const all = groups.flatMap((g) => g.subcategories);
  const needle = search.trim().toLowerCase();
  const rows = toRows(
    groupKey ? groups.filter((g) => g.key === groupKey) : groups,
    (s) => (!acceptance || s.acceptance === acceptance) && (!needle || matches(s, needle)),
  );

  const columns: TableProps<Row>['columns'] = [
    {
      title: t('categories.columns.group'),
      key: 'group',
      width: 200,
      onCell: (row) => ({ rowSpan: row.span, style: { verticalAlign: 'top' } }),
      render: (_, row) => (
        <Flex vertical>
          <b>{localized(row.group.name)}</b>
          <Typography.Text type="secondary" className="mono" style={{ fontSize: 12 }}>
            {row.group.code}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('categories.columns.subcategory'),
      key: 'subcategory',
      render: (_, row) => (
        <Flex vertical align="flex-start">
          <span>
            <span className="muted mono">{`${row.code} `}</span>
            <span className={row.hidden ? 'muted' : undefined}>{localized(row.name)}</span>
          </span>
          {row.hidden && (
            <Tooltip title={t('categories.hiddenHint')}>
              <span>
                <Pill tone="neutral">{t('categories.hiddenBadge')}</Pill>
              </span>
            </Tooltip>
          )}
          {row.examples && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {row.examples}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    { title: t('categories.columns.mcc'), dataIndex: 'mcc', className: 'mono', width: 72 },
    {
      title: t('categories.columns.risk'),
      key: 'risk',
      render: (_, row) => <CategoryPolicy kind="risk" value={row.risk} quiet />,
    },
    {
      title: t('categories.columns.acceptance'),
      key: 'acceptance',
      render: (_, row) => <CategoryPolicy kind="acceptance" value={row.acceptance} quiet />,
    },
    {
      title: (
        <Tooltip title={t('categories.installmentHint')}>
          <span>
            {t('categories.columns.installment')} <InfoCircleOutlined className="muted" />
          </span>
        </Tooltip>
      ),
      key: 'installment',
      render: (_, row) => <CategoryPolicy kind="installment" value={row.installment} quiet />,
    },
    {
      title: t('categories.columns.merchants'),
      dataIndex: 'merchants',
      align: 'right',
      width: 124,
      render: (n: number) => (n ? formatNumber(n) : <span className="muted">—</span>),
    },
    ...(editable
      ? [
          {
            key: 'actions',
            width: 56,
            render: (_: unknown, row: Row) => (
              <RowActions
                loading={
                  (remove.isPending && remove.variables === row.key) ||
                  (visibility.isPending && visibility.variables.key === row.key)
                }
                actions={[
                  { key: 'edit', label: t('categories.edit') },
                  {
                    key: 'visibility',
                    label: t(row.hidden ? 'categories.show' : 'categories.hide'),
                    confirm: row.hidden
                      ? undefined
                      : {
                          title: t('categories.hideConfirm', { name: localized(row.name) }),
                          description: t('categories.hiddenHint'),
                        },
                  },
                  {
                    key: 'remove',
                    label: row.merchants ? t('categories.inUse') : t('ui:actions.delete'),
                    danger: true,
                    disabled: row.merchants > 0,
                    confirm: { title: t('categories.removeConfirm', { name: localized(row.name) }) },
                  },
                ]}
                onSelect={(action) => {
                  if (action === 'edit') setDrawer(row);
                  else if (action === 'visibility') visibility.mutate({ key: row.key, hidden: !row.hidden });
                  else remove.mutate(row.key);
                }}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Flex vertical gap={12} style={{ padding: 16, borderBottom: '1px solid var(--color-border)' }}>
        <Flex gap={8} wrap align="center">
          <Input
            prefix={<SearchOutlined />}
            placeholder={t('categories.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            allowClear
            style={{ width: 260, maxWidth: '100%' }}
          />
          <Select
            value={groupKey}
            onChange={setGroupKey}
            style={{ width: 240, maxWidth: '100%' }}
            showSearch={{ optionFilterProp: 'label' }}
            options={[
              { value: '', label: t('categories.allGroups') },
              ...groups.map((g) => ({ value: g.key, label: `${g.code} · ${localized(g.name)}` })),
            ]}
          />
          <Segmented<CategoryAcceptance | ''>
            value={acceptance}
            onChange={setAcceptance}
            options={[
              { value: '', label: `${t('categories.acceptanceAll')} · ${all.length}` },
              ...CATEGORY_ACCEPTANCE.map((a) => ({
                value: a,
                label: `${t(`ui:category.acceptance.${a}`)} · ${all.filter((s) => s.acceptance === a).length}`,
              })),
            ]}
          />
        </Flex>
        <Flex gap={12} align="center" justify="space-between" wrap>
          <Typography.Text type="secondary" style={{ fontSize: 13, flex: '1 1 320px' }}>
            {t('categories.rule')}
          </Typography.Text>
          {editable && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawer('new')}>
              {t('categories.add')}
            </Button>
          )}
        </Flex>
      </Flex>

      <Table<Row>
        rowKey="key"
        columns={columns}
        dataSource={rows}
        loading={query.isFetching && !query.data}
        pagination={false}
        tableLayout="auto"
        scroll={{ x: 900 }}
        locale={{ emptyText: t('categories.empty') }}
      />

      <CategoryDrawer state={drawer} groups={groups} onClose={() => setDrawer(null)} />
    </Card>
  );
}
