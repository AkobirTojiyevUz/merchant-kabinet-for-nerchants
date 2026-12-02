import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  ApiError,
  feedback,
  formatDate,
  formatMoney,
  formatNumber,
  PageHeader,
  useAction,
  useDebounced,
  useUrlFilters,
} from '@uzcard/ui';
import { Alert, Button, Card, DatePicker, Flex, Input, Segmented, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { cabinetPath } from '@/app/sections';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { operationQueries, operationsApi } from './api';
import { OperationsList } from './OperationsList';
import { OpsUnavailable } from './OpsUnavailable';
import {
  OPERATION_STATUSES,
  PERIOD_PRESETS,
  type OperationFilters,
  type OperationStatus,
  type PeriodPreset,
} from './types';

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

const orUndefined = <T extends string>(value: string) => (value || undefined) as T | undefined;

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

  const filters: OperationFilters = {
    period: raw.period as PeriodPreset,
    from: orUndefined(raw.from),
    to: orUndefined(raw.to),
    branchId: orUndefined(raw.branchId),
    tid: orUndefined(raw.tid),
    product: orUndefined<ProductCode>(raw.product),
    status: orUndefined<OperationStatus>(raw.status),
    rrn: orUndefined(raw.rrn),
    page: raw.page,
    pageSize: raw.pageSize,
  };

  const query = useQuery(operationQueries.list(merchantId, filters));
  const data = query.data;
  const unavailable = query.error instanceof ApiError && query.error.code === 'ops_unavailable';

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
  const retry = async () => {
    const result = await query.refetch();
    if (result.isError) feedback.info(t('stillUnavailable'));
  };

  return (
    <div className="page">
      <PageHeader
        title={access.scoped ? t('titleScoped', { branch: membership?.scopeLabel ?? '' }) : t('title')}
        description={access.scoped ? t('subtitleScoped', { date: asOf }) : t('subtitle', { date: asOf })}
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

      <Card>
        <Flex gap={12} wrap align="end">
          <Field label={t('filters.period')}>
            <Select
              value={filters.period}
              style={{ width: 170 }}
              onChange={(period) => setFilters({ period, from: '', to: '' })}
              options={PERIOD_PRESETS.map((p) => ({ value: p, label: t(`periods.${p}`) }))}
            />
          </Field>
          {filters.period === 'custom' && (
            <Field label={t('filters.dates')}>
              <DatePicker.RangePicker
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
              />
            </Field>
          )}
          {!access.scoped && (
            <Field label={t('filters.branch')}>
              <Select
                value={raw.branchId}
                style={{ width: 200 }}
                onChange={(branchId) => setFilters({ branchId, tid: '' })}
                options={[
                  { value: '', label: t('filters.allBranches') },
                  ...(data?.facets.branches ?? []).map((b) => ({ value: b.id, label: b.label })),
                ]}
              />
            </Field>
          )}
          <Field label={t('filters.terminal')}>
            <Select
              value={raw.tid}
              style={{ width: 170 }}
              onChange={(tid) => setFilters({ tid })}
              options={[{ value: '', label: t('filters.allTerminals') }, ...terminalOptions]}
            />
          </Field>
          <Field label={t('filters.product')}>
            <Select
              value={raw.product}
              style={{ width: 210 }}
              onChange={(product) => setFilters({ product })}
              options={[
                { value: '', label: t('filters.allProducts') },
                ...PRODUCTS.map((p) => ({ value: p, label: t(`common:product.${p}`) })),
              ]}
            />
          </Field>
          <Field label={t('filters.rrn')}>
            <Input
              prefix={<SearchOutlined />}
              inputMode="numeric"
              maxLength={12}
              placeholder={t('filters.rrnPlaceholder')}
              value={rrnInput}
              onChange={(e) => setRrnInput(e.target.value.replace(/\D/g, ''))}
              allowClear
              style={{ width: 170 }}
            />
          </Field>
        </Flex>
      </Card>

      <Flex align="center" justify="space-between" gap={12} wrap>
        <Segmented
          value={raw.status}
          onChange={(status) => setFilters({ status })}
          options={[
            { value: '', label: t('statusAll') },
            ...OPERATION_STATUSES.map((s) => ({ value: s, label: t(`common:status.operation.${s}`) })),
          ]}
        />
        {data && !unavailable && (
          <Typography.Text type="secondary">
            {t('found', { count: data.total, date: asOf })}
            {' · '}
            {t('turnover', {
              sales: formatNumber(data.totals.count),
              amount: formatMoney(data.totals.amount, t('common:currency')),
            })}
          </Typography.Text>
        )}
      </Flex>

      {unavailable ? (
        <OpsUnavailable onRetry={() => void retry()} retrying={query.isFetching} />
      ) : (
        <OperationsList
          page={data}
          loading={query.isFetching}
          error={query.isError ? query.error : null}
          onRetry={() => void query.refetch()}
          onPage={(page, pageSize) => setFilters({ page, pageSize })}
        />
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex vertical gap={4}>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {label}
      </Typography.Text>
      {children}
    </Flex>
  );
}
