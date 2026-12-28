import {
  DownloadOutlined,
  RiseOutlined,
  RollbackOutlined,
  UnorderedListOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  ApiError,
  feedback,
  FilterBar,
  formatDate,
  formatNumber,
  formatTiyin,
  PageHeader,
  StatCard,
  StatGrid,
  useAction,
  useDebounced,
  useUrlFilters,
  ViewTabs,
} from '@uzcard/ui';
import { Alert, Button, DatePicker, Select } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cabinetPath } from '@/app/sections';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { INSTALLMENT_PRODUCTS } from '@/shared/types/domain';
import { operationQueries, operationsApi } from './api';
import { OperationsList } from './OperationsList';
import { OpsUnavailable } from './OpsUnavailable';
import { OPERATION_STATUSES, PERIOD_PRESETS, type OperationFilters, type PeriodPreset } from './types';

const DEFAULTS = {
  period: '30',
  from: '',
  to: '',
  branchId: '',
  tid: '',
  product: '',
  status: '',
  rrn: '',
  page: 1,
  pageSize: 20,
};

const orUndefined = (value: string) => value || undefined;

/** A value typed into the address that the server does not know counts as no filter. */
const known = <T extends string>(options: readonly T[], value: string) => options.find((o) => o === value);

const DAY = 'YYYY-MM-DD';

/** Dates of «Свой период»: the last 30 days until the user picks their own. */
function customRange(from: string, to: string) {
  const valid = dayjs(from, DAY).isValid() && dayjs(to, DAY).isValid() && from <= to;
  return valid ? { from, to } : { from: dayjs().subtract(29, 'day').format(DAY), to: dayjs().format(DAY) };
}

const positive = (value: number, fallback: number) =>
  Number.isInteger(value) && value > 0 ? value : fallback;

export function OperationsPage() {
  const { t } = useTranslation(['operations', 'common']);
  const merchantId = useMerchantId();
  const { access, membership } = useSession();
  const [raw, setFilters] = useUrlFilters(DEFAULTS);
  const [rrnInput, setRrnInput] = useState(raw.rrn);
  const rrn = useDebounced(rrnInput);

  useEffect(() => {
    if (rrn !== raw.rrn) setFilters({ rrn });
  }, [rrn, raw.rrn, setFilters]);

  const period = known(PERIOD_PRESETS, raw.period) ?? (DEFAULTS.period as PeriodPreset);
  const product = known(INSTALLMENT_PRODUCTS, raw.product);
  const status = known(OPERATION_STATUSES, raw.status);
  const filters: OperationFilters = {
    period,
    ...(period === 'custom' && customRange(raw.from, raw.to)),
    branchId: orUndefined(raw.branchId),
    tid: orUndefined(raw.tid),
    product,
    status,
    rrn: orUndefined(raw.rrn),
    page: positive(raw.page, 1),
    pageSize: Math.min(positive(raw.pageSize, DEFAULTS.pageSize), 100),
  };

  const query = useQuery(operationQueries.list(merchantId, filters));
  const data = query.data;
  const unavailable = query.error instanceof ApiError && query.error.is('SALES_OPERATIONS_UNAVAILABLE');

  const exportCsv = useAction(() => operationsApi.exportCsv(merchantId, filters), {
    success: t('exported', { count: data?.total ?? 0 }),
  });

  const terminalOptions = useMemo(
    () =>
      (data?.facets.terminals ?? [])
        .filter((term) => !filters.branchId || term.branchId === filters.branchId)
        .map((term) => ({ value: term.tid, label: term.tid })),
    [data?.facets.terminals, filters.branchId],
  );

  const asOf = data ? formatDate(data.dataAsOf, 'dateTime') : '';
  const sum = (tiyin: number) => formatTiyin(tiyin, t('common:currency'));
  const retry = async () => {
    const result = await query.refetch();
    if (result.isError) feedback.info(t('stillUnavailable'));
  };

  const toolbar = (
    <>
      <ViewTabs
        tabs={[
          { key: '', label: t('statusAll') },
          ...OPERATION_STATUSES.map((s) => ({ key: s, label: t(`common:status.operation.${s}`) })),
        ]}
        value={status ?? ''}
        onChange={(next) => setFilters({ status: next })}
      />
      <FilterBar
        search={rrnInput}
        onSearch={(value) => setRrnInput(value.replace(/\D/g, '').slice(0, 12))}
        searchPlaceholder={t('filters.rrn')}
      >
        <Select
          aria-label={t('filters.period')}
          value={filters.period}
          onChange={(next) =>
            setFilters({
              period: next,
              ...(next === 'custom' ? customRange('', '') : { from: '', to: '' }),
            })
          }
          options={PERIOD_PRESETS.map((p) => ({ value: p, label: t(`periods.${p}`) }))}
          style={{ width: 150 }}
        />
        {period === 'custom' && (
          <DatePicker.RangePicker
            aria-label={t('filters.dates')}
            format="DD.MM.YYYY"
            allowClear={false}
            value={filters.from && filters.to ? [dayjs(filters.from), dayjs(filters.to)] : null}
            disabledDate={(d) => d.isAfter(dayjs())}
            onChange={(range) =>
              setFilters({
                from: range?.[0]?.format('YYYY-MM-DD') ?? '',
                to: range?.[1]?.format('YYYY-MM-DD') ?? '',
              })
            }
            style={{ width: 250 }}
          />
        )}
        {!access.scoped && (
          <Select
            aria-label={t('filters.branch')}
            value={raw.branchId}
            onChange={(branchId) => setFilters({ branchId, tid: '' })}
            popupMatchSelectWidth={false}
            options={[
              { value: '', label: t('filters.allBranches') },
              ...(data?.facets.branches ?? []).map((b) => ({ value: b.id, label: b.label })),
            ]}
            style={{ width: 190 }}
          />
        )}
        <Select
          aria-label={t('filters.terminal')}
          value={raw.tid}
          onChange={(tid) => setFilters({ tid })}
          popupMatchSelectWidth={false}
          options={[{ value: '', label: t('filters.allTerminals') }, ...terminalOptions]}
          style={{ width: 170 }}
        />
        <Select
          aria-label={t('filters.product')}
          value={product ?? ''}
          onChange={(next) => setFilters({ product: next })}
          popupMatchSelectWidth={false}
          options={[
            { value: '', label: t('filters.allProducts') },
            ...INSTALLMENT_PRODUCTS.map((p) => ({ value: p, label: t(`common:product.${p}`) })),
          ]}
          style={{ width: 200 }}
        />
      </FilterBar>
    </>
  );

  return (
    <div className="page">
      <PageHeader
        title={access.scoped ? t('titleScoped', { branch: membership?.scopeLabel ?? '' }) : t('title')}
        description={
          asOf && (access.scoped ? t('subtitleScoped', { date: asOf }) : t('subtitle', { date: asOf }))
        }
        extra={
          access.has('export') && (
            <Button
              icon={<DownloadOutlined />}
              loading={exportCsv.isPending}
              disabled={unavailable || !data?.total}
              onClick={() => exportCsv.mutate(undefined)}
            >
              CSV
            </Button>
          )
        }
      />

      {access.scoped && (
        <Alert
          type="info"
          showIcon
          title={
            <>
              {t('refundHint')} <Link to={cabinetPath('guide')}>{t('guideLink')}</Link>
            </>
          }
        />
      )}

      {data && !unavailable && (
        <StatGrid>
          <StatCard
            icon={<UnorderedListOutlined />}
            hue="blue"
            label={t('stats.operations')}
            value={formatNumber(data.total)}
            hint={t('stats.operationsHint', { date: asOf })}
          />
          <StatCard
            icon={<RiseOutlined />}
            hue="green"
            label={t('stats.turnover')}
            value={sum(data.totals.amount)}
            hint={t('stats.salesHint', { count: data.totals.count })}
          />
          <StatCard
            icon={<RollbackOutlined />}
            hue="rose"
            label={t('stats.refunds')}
            value={sum(data.totals.refundAmount)}
            hint={t('stats.refundsHint', { count: data.totals.refundCount })}
          />
          {/* with only refunds or cancellations listed there are no sales to subtract from */}
          {status !== 'refund' && status !== 'cancel' && (
            <StatCard
              icon={<WalletOutlined />}
              hue="violet"
              label={t('stats.net')}
              value={sum(data.totals.netAmount)}
            />
          )}
        </StatGrid>
      )}

      {unavailable ? (
        <OpsUnavailable onRetry={() => void retry()} retrying={query.isFetching} />
      ) : (
        <OperationsList
          page={data}
          loading={query.isFetching}
          error={query.isError ? query.error : null}
          onRetry={() => void query.refetch()}
          onPage={(page, pageSize) => setFilters({ page, pageSize })}
          toolbar={toolbar}
        />
      )}
    </div>
  );
}
