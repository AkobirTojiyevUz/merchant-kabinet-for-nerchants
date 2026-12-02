import dayjs from 'dayjs';
import { HttpResponse } from 'msw';
import type { FunnelFilters, FunnelReport, FunnelSourceRow, FunnelStageCode } from '@/features/funnel/types';
import type { Channel, Region } from '@/shared/types/domain';
import { db, findMerchant } from '../db';
import { secured } from '../http';

const STAGES: FunnelStageCode[] = ['started', 'link_opened', 'offer_signed', 'terminals_live', 'first_sale'];
const MEDIAN_HOURS = [null, 6, 29, 0, 58];

const CHANNEL_STAGES: Record<Channel, number[]> = {
  agent: [39, 30, 23, 23, 15],
  bank: [24, 19, 15, 14, 11],
  self: [25, 20, 15, 15, 11],
  landing: [6, 5, 4, 4, 3],
};

const REGION_SHARE: Record<Region, number> = {
  tashkent: 0.55,
  samarkand: 0.15,
  bukhara: 0.1,
  fergana: 0.1,
  andijan: 0.05,
  namangan: 0.05,
};

type Stats = [drafts: number, signed: number, firstSale: number, stuck: number | null];

const AGENT_STATS: Record<string, Stats> = { ag1: [18, 11, 7, 4], ag2: [9, 4, 2, 1], ag3: [12, 8, 6, 0] };
const CHANNEL_STATS: Partial<Record<Channel, Stats>> = { bank: [24, 15, 11, 2], self: [31, 19, 14, null] };

/** Older months get a stable pseudo-random volume so switching the month visibly changes the report. */
function monthFactor(month: string) {
  if (month === dayjs().format('YYYY-MM')) return 1;
  const hash = [...month].reduce((sum, ch) => sum + ch.charCodeAt(0) * 7, 0);
  return 0.75 + (hash % 30) / 100;
}

function readFilters(url: URL): FunnelFilters {
  const p = url.searchParams;
  return {
    month: p.get('month') || dayjs().format('YYYY-MM'),
    channel: (p.get('channel') || undefined) as Channel | undefined,
    region: (p.get('region') || undefined) as Region | undefined,
  };
}

function buildReport({ month, channel, region }: FunnelFilters): FunnelReport {
  const factor = monthFactor(month) * (region ? REGION_SHARE[region] : 1);
  const scale = (n: number) => Math.round(n * factor);

  const channels = channel ? [channel] : (Object.keys(CHANNEL_STAGES) as Channel[]);
  const totals = STAGES.map((_, i) => channels.reduce((sum, c) => sum + CHANNEL_STAGES[c][i], 0));

  const toRow = (
    key: string,
    rowChannel: Channel,
    name: string | null,
    stats: Stats,
    k: number,
  ): FunnelSourceRow => ({
    key,
    channel: rowChannel,
    name,
    drafts: Math.round(stats[0] * k),
    signed: Math.round(stats[1] * k),
    firstSale: Math.round(stats[2] * k),
    stuck: stats[3] === null ? null : Math.round(stats[3] * k),
  });

  const agentRows = db.agents
    .filter((a) => AGENT_STATS[a.id] && (!region || a.region === region))
    .map((a) => toRow(a.id, 'agent', a.name, AGENT_STATS[a.id], monthFactor(month)));

  const channelRows = (Object.entries(CHANNEL_STATS) as [Channel, Stats][]).map(([c, stats]) =>
    toRow(c, c, null, stats, factor),
  );

  const sources = [...agentRows, ...channelRows].filter((row) => !channel || row.channel === channel);

  const stuck = db.stuck.filter((s) => {
    const merchant = findMerchant(s.merchantId);
    return (!channel || merchant?.binding.channel === channel) && (!region || merchant?.region === region);
  });

  return {
    stages: STAGES.map((code, i) => ({ code, count: scale(totals[i]), medianHours: MEDIAN_HOURS[i] })),
    sources,
    stuck,
  };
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
    ['source', 'channel', 'drafts', 'signed', 'first_sale', 'stuck'],
    ...report.sources.map((r) => [
      r.name ?? r.channel,
      r.channel,
      r.drafts,
      r.signed,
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
