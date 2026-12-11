import { DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Card,
  Col,
  Flex,
  List,
  Progress,
  Row,
  Select,
  Table,
  Typography,
  type TableProps,
} from 'antd';
import { formatNumber, PageHeader, QueryState, useAction, useUrlFilters, saveBlob } from '@uzcard/ui';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { REGIONS, type Channel, type Region } from '@/shared/types/domain';
import { Pill } from '@/shared/ui/StatusBadge';
import { funnelApi, funnelQueries } from './api';
import type { FunnelFilters, FunnelReport, FunnelSourceRow, FunnelStage } from './types';

const CHANNELS: Channel[] = ['agent', 'bank', 'self', 'landing'];
const LAST_30_DAYS = 'last30';
const MONTHS = Array.from({ length: 6 }, (_, i) => dayjs().subtract(i, 'month').format('YYYY-MM'));
const DEFAULT_FILTERS = { month: LAST_30_DAYS, channel: '', region: '' };

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

function useDuration() {
  const { t } = useTranslation(['funnel', 'ui']);
  return (hours: number | null) => {
    if (hours === null) return '—';
    if (hours < 1) return t('duration.underHour');
    return hours < 24
      ? t('duration.hours', { value: hours })
      : t('duration.days', { value: formatNumber(Math.round((hours / 24) * 10) / 10) });
  };
}

function StageBars({ stages }: { stages: FunnelStage[] }) {
  const { t } = useTranslation(['funnel', 'ui']);
  const duration = useDuration();
  const top = stages[0]?.count ?? 0;
  const last = stages.at(-1)?.count ?? 0;

  return (
    <Card
      title={t('stages.title')}
      extra={
        <Typography.Text type="secondary">
          {t('stages.overall', { value: percent(last, top) })}
        </Typography.Text>
      }
    >
      <Flex vertical gap={14}>
        {stages.map((stage, i) => (
          <Row key={stage.code} gutter={[12, 4]} align="middle">
            <Col xs={24} md={8}>
              {t(`stages.code.${stage.code}`)}
            </Col>
            <Col xs={4} md={2}>
              <b className="mono">{formatNumber(stage.count)}</b>
            </Col>
            <Col xs={20} md={9}>
              <Progress
                percent={percent(stage.count, top)}
                showInfo={false}
                railColor="var(--tone-neutral-bg)"
                strokeColor="var(--brand-primary)"
              />
            </Col>
            <Col xs={12} md={3} className="muted" title={t('stages.conversion')}>
              {i ? `${percent(stage.count, stages[i - 1].count)}%` : '—'}
            </Col>
            <Col xs={12} md={2} className="muted" title={t('stages.median')}>
              {duration(stage.medianHours)}
            </Col>
          </Row>
        ))}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('stages.note')}
        </Typography.Text>
      </Flex>
    </Card>
  );
}

function SourcesTable({ rows }: { rows: FunnelSourceRow[] }) {
  const { t } = useTranslation(['funnel', 'ui']);
  const numeric = (key: 'drafts' | 'registered' | 'connected' | 'firstSale' | 'stuck') => ({
    title: t(`sources.columns.${key}`),
    dataIndex: key,
    align: 'right' as const,
    render: (value: number | null) => (value === null ? '—' : formatNumber(value)),
  });

  const columns: TableProps<FunnelSourceRow>['columns'] = [
    {
      title: t('sources.columns.source'),
      key: 'source',
      render: (_, row) => row.name ?? t(`sources.aggregate.${row.channel}`),
    },
    numeric('drafts'),
    numeric('registered'),
    numeric('connected'),
    numeric('firstSale'),
    numeric('stuck'),
  ];

  return (
    <Card title={t('sources.title')} styles={{ body: { padding: 0 } }}>
      <Table<FunnelSourceRow>
        rowKey="key"
        columns={columns}
        dataSource={rows}
        pagination={false}
        scroll={{ x: 680 }}
      />
    </Card>
  );
}

function StuckList({ items }: { items: FunnelReport['stuck'] }) {
  const { t } = useTranslation(['funnel', 'ui']);

  return (
    <Card
      title={t('stuck.title')}
      extra={<Typography.Text type="secondary">{formatNumber(items.length)}</Typography.Text>}
      styles={{ body: { maxHeight: 440, overflowY: 'auto', paddingBlock: 4 } }}
    >
      <List
        dataSource={items}
        locale={{ emptyText: t('stuck.empty') }}
        rowKey="id"
        renderItem={(item) => (
          <List.Item
            extra={
              <Pill tone={item.days > 3 ? 'warning' : 'neutral'}>
                {t('stuck.days', { count: item.days })}
              </Pill>
            }
          >
            <Flex vertical>
              {/* unfinished registrations have no card yet: they are followed up on «Регистрации» */}
              <Link
                to={item.merchantId ? `/merchants/${item.merchantId}` : '/registrations'}
                style={{ fontWeight: 600 }}
              >
                {item.merchantName}
              </Link>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {t(`stuck.reason.${item.reason}`)}
              </Typography.Text>
            </Flex>
          </List.Item>
        )}
      />
    </Card>
  );
}

export function FunnelPage() {
  const { t } = useTranslation(['funnel', 'common', 'ui']);
  const [raw, setFilters] = useUrlFilters(DEFAULT_FILTERS);
  const filters: FunnelFilters = {
    month: raw.month,
    channel: (raw.channel || undefined) as Channel | undefined,
    region: (raw.region || undefined) as Region | undefined,
  };
  const query = useQuery(funnelQueries.report(filters));

  const exportCsv = useAction(funnelApi.exportCsv, { success: t('exported') });
  const download = () =>
    exportCsv.mutate(filters, { onSuccess: (blob) => saveBlob(blob, `funnel-${filters.month}.csv`) });

  const monthLabel = (month: string) => {
    const label = dayjs(`${month}-01`).format('MMMM YYYY');
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        extra={
          <>
            <Select
              aria-label={t('filters.month')}
              value={raw.month}
              onChange={(month) => setFilters({ month })}
              options={[
                { value: LAST_30_DAYS, label: t('filters.last30') },
                ...MONTHS.map((m) => ({ value: m, label: monthLabel(m) })),
              ]}
              style={{ width: 190 }}
            />
            <Select
              value={raw.channel}
              onChange={(channel) => setFilters({ channel })}
              options={[
                { value: '', label: t('filters.allChannels') },
                ...CHANNELS.map((c) => ({ value: c, label: t(`common:channel.${c}`) })),
              ]}
              style={{ width: 170 }}
            />
            <Select
              value={raw.region}
              onChange={(region) => setFilters({ region })}
              options={[
                { value: '', label: t('filters.allRegions') },
                ...REGIONS.map((r) => ({ value: r, label: t(`common:region.${r}`) })),
              ]}
              style={{ width: 170 }}
            />
            <Button icon={<DownloadOutlined />} loading={exportCsv.isPending} onClick={download}>
              {t('ui:actions.export')}
            </Button>
          </>
        }
      />

      <QueryState query={query}>
        {(report) => (
          <>
            <StageBars stages={report.stages} />
            <Row gutter={[16, 16]} align="top">
              <Col xs={24} xl={16}>
                <SourcesTable rows={report.sources} />
              </Col>
              <Col xs={24} xl={8}>
                <StuckList items={report.stuck} />
              </Col>
            </Row>
          </>
        )}
      </QueryState>
    </div>
  );
}
