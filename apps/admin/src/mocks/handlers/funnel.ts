import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { FunnelFilters, FunnelReport, FunnelSourceRow, StuckMerchant } from '@/features/funnel/types';
import type { Channel, Region } from '@/shared/types/domain';
import { db } from '../db';
import { secured } from '../http';
import { FUNNEL_STAGES, type PipelineEntry } from '../seed';

export const LAST_30_DAYS = 'last30';

const stageIndex = (entry: PipelineEntry) => FUNNEL_STAGES.indexOf(entry.reached);

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function readFilters(url: URL): FunnelFilters {
  const p = url.searchParams;
  return {
    month: p.get('month') || LAST_30_DAYS,
    channel: (p.get('channel') || undefined) as Channel | undefined,
    region: (p.get('region') || undefined) as Region | undefined,
  };
}

function inPeriod(entry: PipelineEntry, month: string) {
  const started = dayjs(entry.startedAt);
  return month === LAST_30_DAYS
    ? started.isAfter(dayjs().subtract(30, 'day'))
    : started.format('YYYY-MM') === month;
}

/** Everything is counted from the onboarding pipeline, so the report always matches the merchant list. */
function buildReport({ month, channel, region }: FunnelFilters): FunnelReport {
  const entries = db.pipeline.filter(
    (e) => inPeriod(e, month) && (!channel || e.channel === channel) && (!region || e.region === region),
  );

  const stages = FUNNEL_STAGES.map((code, i) => {
    const reached = entries.filter((e) => stageIndex(e) >= i);
    return {
      code,
      count: reached.length,
      medianHours: i ? median(reached.map((e) => e.stageHours[i] ?? 0)) : null,
    };
  });

  const row = (
    key: string,
    rowChannel: Channel,
    name: string | null,
    group: PipelineEntry[],
  ): FunnelSourceRow => ({
    key,
    channel: rowChannel,
    name,
    drafts: group.length,
    registered: group.filter((e) => stageIndex(e) >= FUNNEL_STAGES.indexOf('registered')).length,
    connected: group.filter((e) => stageIndex(e) >= FUNNEL_STAGES.indexOf('connected')).length,
    firstSale: group.filter((e) => e.reached === 'first_sale').length,
    stuck: rowChannel === 'self' || rowChannel === 'landing' ? null : group.filter((e) => e.stuck).length,
  });

  const agentRows = db.agents
    .map((a) =>
      row(
        a.id,
        'agent',
        a.name,
        entries.filter((e) => e.ownerId === a.id),
      ),
    )
    .filter((r) => r.drafts > 0);
  const channelRows = (['bank', 'self', 'landing'] as const)
    .map((c) =>
      row(
        c,
        c,
        null,
        entries.filter((e) => e.channel === c),
      ),
    )
    .filter((r) => r.drafts > 0);

  const stuck: StuckMerchant[] = entries
    .filter((e) => e.stuck)
    .map((e) => ({
      id: e.id,
      merchantId: e.merchantId,
      merchantName: e.name,
      reason: e.stuck!,
      days: dayjs().diff(dayjs(e.startedAt), 'day'),
    }))
    .sort((a, b) => b.days - a.days);

  return { stages, sources: [...agentRows, ...channelRows], stuck };
}

function toCsv(report: FunnelReport) {
  const lines = [
    ['stage', 'count', 'conversion_percent', 'median_hours'],
    ...report.stages.map((s, i, all) => [
      s.code,
      s.count,
      i && all[i - 1].count ? Math.round((s.count / all[i - 1].count) * 100) : '',
      s.medianHours ?? '',
    ]),
    [],
    ['source', 'channel', 'drafts', 'registered', 'connected', 'first_sale', 'stuck'],
    ...report.sources.map((r) => [
      r.name ?? r.channel,
      r.channel,
      r.drafts,
      r.registered,
      r.connected,
      r.firstSale,
      r.stuck ?? '',
    ]),
  ];
  const excelBom = String.fromCharCode(0xfeff);
  return excelBom + lines.map((cells) => cells.join(';')).join('\r\n');
}

export const funnelHandlers = [
  secured.get('/funnel', 'funnel.view', ({ request }) =>
    HttpResponse.json(buildReport(readFilters(new URL(request.url)))),
  ),

  secured.get('/funnel/export', 'funnel.view', ({ request }) => {
    const filters = readFilters(new URL(request.url));
    return new HttpResponse(toCsv(buildReport(filters)), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="funnel-${filters.month}.csv"`,
      },
    });
  }),
];
