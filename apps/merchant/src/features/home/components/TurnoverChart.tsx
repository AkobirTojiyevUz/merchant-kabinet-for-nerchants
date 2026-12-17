import { formatDate, formatNumber, tiyinToSum } from '@uzcard/ui';
import { Flex, Table, Tooltip, Typography } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Dashboard, SeriesPoint } from '../types';
import styles from '../Home.module.css';

const SERIES = ['bnpl', 'islamic'] as const;
const SERIES_COLOR = { bnpl: 'var(--brand-primary)', islamic: 'var(--tone-warning-fg)' } as const;
const NICE_FACTORS = [1, 2, 2.5, 5, 10];
const BAR = 10;
const GAP = 4;
const HEIGHT = 100;

/** Tiyin → millions of sum. */
const millions = (tiyin: number) => tiyinToSum(tiyin) / 1_000_000;
const total = (p: SeriesPoint) => p.bnpl + p.islamic;

/** Top of the axis: twice the smallest round step (1, 2, 2.5, 5 × 10ⁿ) covering half the max. */
function niceTop(max: number) {
  if (max <= 0) return 10;
  const half = max / 2;
  const magnitude = 10 ** Math.floor(Math.log10(half));
  return NICE_FACTORS.map((f) => f * magnitude).find((step) => step >= half)! * 2;
}

interface Props {
  data: Dashboard;
  showLegend: boolean;
  asTable: boolean;
}

export function TurnoverChart({ data, showLegend, asTable }: Props) {
  const { t } = useTranslation(['home', 'common']);
  const { series, granularity } = data;

  const label = (p: SeriesPoint) =>
    granularity === 'week'
      ? `${formatDate(p.from, 'dayMonth')}–${formatDate(p.to, 'dayMonth')}`
      : formatDate(p.to);
  const mln = (value: number) => formatNumber(Math.round(millions(value) * 10) / 10);

  const top = useMemo(() => niceTop(Math.max(...series.map((p) => millions(total(p))), 0)), [series]);
  const sum = series.reduce((acc, p) => acc + total(p), 0);
  const width = series.length * (BAR + GAP);
  const y = (value: number) => (millions(value) / top) * HEIGHT;

  if (asTable) {
    return (
      <Table<SeriesPoint>
        size="small"
        rowKey="from"
        pagination={false}
        scroll={{ y: 260 }}
        dataSource={[...series].reverse()}
        columns={[
          {
            title: granularity === 'week' ? t('chart.week') : t('chart.date'),
            key: 'label',
            render: (_, p) => label(p),
          },
          ...SERIES.map((s) => ({
            title: t(`chart.series.${s}`),
            key: s,
            align: 'right' as const,
            render: (_: unknown, p: SeriesPoint) => mln(p[s]),
          })),
          { title: t('chart.total'), key: 'total', align: 'right', render: (_, p) => <b>{mln(total(p))}</b> },
        ]}
      />
    );
  }

  const ticks = [series[0], series[Math.floor(series.length / 2)], series[series.length - 1]].filter(Boolean);

  return (
    <Flex vertical gap={8} style={{ flex: 1 }}>
      <div className={styles.chart}>
        <div className={styles.axis} aria-hidden>
          {[top, top / 2, 0].map((v) => (
            <span key={v}>{formatNumber(v)}</span>
          ))}
        </div>
        <svg
          className={styles.plot}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={t(granularity === 'week' ? 'chart.ariaWeek' : 'chart.ariaDay', {
            count: series.length,
            total: mln(sum),
          })}
        >
          {[0, 0.5, 1].map((f) => (
            <line
              key={f}
              className={styles.grid}
              x1={0}
              x2={width}
              y1={HEIGHT * f}
              y2={HEIGHT * f}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {series.map((p, i) => {
            const uz = y(p.bnpl);
            const isl = y(p.islamic);
            return (
              <Tooltip
                key={p.from}
                title={
                  <Flex vertical>
                    <b>{label(p)}</b>
                    <span>{t('chart.tipTotal', { value: mln(total(p)) })}</span>
                    {showLegend && (
                      <span>{t('chart.tipSplit', { bnpl: mln(p.bnpl), islamic: mln(p.islamic) })}</span>
                    )}
                    <span>{t('chart.tipCount', { count: p.count })}</span>
                  </Flex>
                }
              >
                <g className={styles.bar}>
                  <rect x={i * (BAR + GAP)} y={0} width={BAR + GAP} height={HEIGHT} fill="transparent" />
                  {total(p) === 0 && (
                    <rect
                      className={styles.empty}
                      x={i * (BAR + GAP)}
                      y={HEIGHT - 1.5}
                      width={BAR}
                      height={1.5}
                      rx={0.5}
                    />
                  )}
                  <rect
                    fill={SERIES_COLOR.bnpl}
                    x={i * (BAR + GAP)}
                    y={HEIGHT - uz}
                    width={BAR}
                    height={uz}
                    rx={1}
                  />
                  {isl > 0 && (
                    <rect
                      fill={SERIES_COLOR.islamic}
                      x={i * (BAR + GAP)}
                      y={HEIGHT - uz - isl - (uz ? 1 : 0)}
                      width={BAR}
                      height={isl}
                      rx={1}
                    />
                  )}
                </g>
              </Tooltip>
            );
          })}
        </svg>
        <span />
        <div className={styles.ticks}>
          {ticks.map((p) => (
            <span key={p.from}>{label(p)}</span>
          ))}
        </div>
      </div>
      {showLegend && (
        <Flex gap={16} wrap>
          {SERIES.map((s) => (
            <Typography.Text key={s} type="secondary" style={{ fontSize: 12 }}>
              <span className={styles.swatch} style={{ background: SERIES_COLOR[s] }} />
              {t(`common:product.${s}`)}
            </Typography.Text>
          ))}
        </Flex>
      )}
    </Flex>
  );
}
