import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { ApiError, describeError, formatCompact, formatDate, formatNumber, tiyinToSum } from '@uzcard/ui';
import {
  Button,
  Card,
  Col,
  Flex,
  Progress,
  Result,
  Row,
  Segmented,
  Select,
  Skeleton,
  Typography,
} from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OpsUnavailable } from '@/features/operations/OpsUnavailable';
import { useMerchantId } from '@/shared/session/useSession';
import { INSTALLMENT_PRODUCTS, type InstallmentProduct } from '@/shared/types/domain';
import { useComingSoonPreview } from '@/shared/ui/comingSoonPreview';
import { homeQueries } from '../api';
import { DASHBOARD_PERIODS, type Dashboard, type DashboardPeriod, type Metric } from '../types';
import { RecentSales } from './RecentSales';
import { TurnoverChart } from './TurnoverChart';
import styles from '../Home.module.css';

/** Tiles of the KPI row; refunds and net turnover go into the turnover tile's note. */
type KpiKey = keyof Pick<Dashboard['kpis'], 'turnover' | 'count' | 'average' | 'qrShare'>;

/** Cards in one row stretch to the same height; their body takes the free space. */
const FILL = {
  style: { flex: 1, height: '100%', display: 'flex', flexDirection: 'column' },
  styles: { body: { flex: 1, display: 'flex', flexDirection: 'column' } },
} as const;

function Delta({ metric, points }: { metric: Metric; points?: boolean }) {
  const { t } = useTranslation('home');
  if (metric.delta === null) return <span className={styles.delta}>{t('delta.none')}</span>;
  const up = metric.delta >= 0;
  const value = Math.abs(metric.delta);
  return (
    <span
      className={styles.delta}
      style={{ color: up ? 'var(--color-success)' : 'var(--color-danger-text)' }}
    >
      {up ? <ArrowUpOutlined /> : <ArrowDownOutlined />}{' '}
      {points ? t('delta.points', { value }) : t('delta.percent', { value })}
    </span>
  );
}

function Shares({
  rows,
}: {
  rows: { key: string; label: string; value: string; percent: number; bar: number }[];
}) {
  return (
    <Flex vertical gap={10}>
      {rows.map((row) => (
        <div key={row.key}>
          <Flex justify="space-between" gap={8} style={{ fontSize: 13 }}>
            <span>{row.label}</span>
            <span>
              <b>{row.value}</b> <Typography.Text type="secondary">{`${row.percent}%`}</Typography.Text>
            </span>
          </Flex>
          <Progress
            percent={row.bar}
            showInfo={false}
            size="small"
            strokeColor="var(--brand-primary)"
            railColor="var(--tone-neutral-bg)"
          />
        </div>
      ))}
    </Flex>
  );
}

/** «Продажи в рассрочку»: KPIs, turnover chart, branch and term shares, latest sales. */
export function SalesDashboard() {
  const { t } = useTranslation(['home', 'common', 'ui']);
  const merchantId = useMerchantId();
  const [period, setPeriod] = useState<DashboardPeriod>(30);
  const [product, setProduct] = useState<InstallmentProduct | ''>('');
  const [asTable, setAsTable] = useState(false);
  const preview = useComingSoonPreview();
  const query = useQuery({
    ...homeQueries.dashboard(merchantId, { period, product: product || undefined }),
    enabled: !preview,
  });
  const data = query.data;
  const currency = t('common:currency');

  const header = (
    <Flex align="center" gap={12} wrap>
      <Typography.Title level={4} style={{ margin: 0, flex: 1 }}>
        {t('sales.title')}
      </Typography.Title>
      <Segmented<DashboardPeriod>
        value={period}
        onChange={setPeriod}
        options={DASHBOARD_PERIODS.map((p) => ({ value: p, label: t('sales.period', { count: p }) }))}
      />
      <Select
        value={product}
        onChange={setProduct}
        style={{ width: 210 }}
        options={[
          { value: '', label: t('sales.allProducts') },
          ...INSTALLMENT_PRODUCTS.map((p) => ({ value: p, label: t(`common:product.${p}`) })),
        ]}
      />
    </Flex>
  );

  if (query.isError && !data) {
    const down = query.error instanceof ApiError && query.error.is('SALES_UNAVAILABLE');
    return (
      <Flex vertical gap={16}>
        {header}
        {down ? (
          <OpsUnavailable compact onRetry={() => void query.refetch()} retrying={query.isFetching} />
        ) : (
          <Card>
            <Result
              status="warning"
              title={t('ui:state.loadFailed')}
              subTitle={describeError(query.error)}
              extra={<Button onClick={() => void query.refetch()}>{t('ui:actions.reload')}</Button>}
            />
          </Card>
        )}
      </Flex>
    );
  }

  if (!data) {
    return (
      <Flex vertical gap={16}>
        {header}
        <Skeleton active paragraph={{ rows: 8 }} />
      </Flex>
    );
  }

  const money = (tiyin: number) => `${formatCompact(tiyinToSum(tiyin))} ${currency}`;
  const refunds = data.kpis.refundCount.value;
  const kpis: { key: KpiKey; value: string; points?: boolean; note?: string }[] = [
    {
      key: 'turnover',
      value: money(data.kpis.turnover.value),
      note: refunds
        ? t('kpis.refundNote', {
            count: refunds,
            amount: money(data.kpis.refundAmount.value),
            net: money(data.kpis.netAmount.value),
          })
        : undefined,
    },
    { key: 'count', value: formatNumber(data.kpis.count.value) },
    { key: 'average', value: money(data.kpis.average.value) },
    { key: 'qrShare', value: `${data.kpis.qrShare.value}%`, points: true, note: t('kpis.qrNote') },
  ];
  const topBranch = Math.max(...data.branches.map((b) => b.amount), 1);
  const showLegend = !product && data.series.some((p) => p.islamic > 0);

  return (
    <Flex vertical gap={16}>
      {header}

      <Row gutter={[12, 12]}>
        {kpis.map((k) => (
          <Col key={k.key} xs={12} lg={6}>
            <div className={styles.tile}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {t(`kpis.${k.key}`)}
              </Typography.Text>
              <div className={styles.tileValue}>{k.value}</div>
              <Delta metric={data.kpis[k.key]} points={k.points} />
              {k.note && (
                <Typography.Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
                  {k.note}
                </Typography.Text>
              )}
            </div>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} align="stretch">
        <Col xs={24} xl={16}>
          <Card
            {...FILL}
            title={t(data.granularity === 'week' ? 'chart.titleWeek' : 'chart.titleDay')}
            extra={
              <Button type="link" size="small" onClick={() => setAsTable((v) => !v)}>
                {asTable ? t('chart.asChart') : t('chart.asTable')}
              </Button>
            }
          >
            <TurnoverChart data={data} showLegend={showLegend} asTable={asTable} />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card {...FILL} title={t('branches.title')}>
            {data.branches.length ? (
              <Shares
                rows={data.branches.map((b) => ({
                  key: b.branchId ?? 'none',
                  label: b.label,
                  value: t('mln', { value: formatNumber(Math.round(tiyinToSum(b.amount) / 100_000) / 10) }),
                  percent: b.share,
                  bar: Math.round((b.amount / topBranch) * 100),
                }))}
              />
            ) : (
              <Typography.Text type="secondary">{t('sales.empty')}</Typography.Text>
            )}
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <RecentSales operations={data.recent} />
        </Col>
        <Col xs={24} xl={8}>
          <Card {...FILL} title={t('terms.title')}>
            <Shares
              rows={data.terms.map((r) => ({
                key: String(r.term),
                label: t('terms.term', { count: r.term }),
                value: '',
                percent: r.share,
                bar: r.share,
              }))}
            />
            <Typography.Paragraph
              type="secondary"
              style={{ margin: 'auto 0 0', paddingTop: 12, fontSize: 12 }}
            >
              {product === 'islamic' ? t('terms.islamicNote') : t('terms.cardNote')}
            </Typography.Paragraph>
          </Card>
        </Col>
      </Row>

      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('sales.footer', { date: formatDate(data.dataAsOf, 'dateTime') })}
      </Typography.Text>
    </Flex>
  );
}
