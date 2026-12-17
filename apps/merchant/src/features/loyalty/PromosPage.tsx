import { GiftOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  ConfirmButton,
  formatDate,
  formatMoney,
  formatNumber,
  PageHeader,
  Pill,
  QueryState,
  useAction,
  useUrlFilters,
} from '@uzcard/ui';
import { Button, Card, Col, Empty, Flex, Row, Segmented, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { ComingSoon } from '@/shared/ui/ComingSoon';
import { useComingSoonPreview } from '@/shared/ui/comingSoonPreview';
import { loyaltyApi, loyaltyKeys, loyaltyQueries } from './api';
import { PROMO_FILTERS, type Promo, type PromoFilter } from './types';
import styles from './Loyalty.module.css';

type ShownState = Promo['state'] | 'active';

const TONES = { active: 'success', available: 'info', scheduled: 'warning', finished: 'neutral' } as const;
const DEFAULT_FILTERS = { filter: 'all' as PromoFilter };

/** The merchant's own view: a joined promo that still runs is «active». */
const shownState = (p: Promo): ShownState => (p.joined && p.state !== 'finished' ? 'active' : p.state);

const matches = (p: Promo, filter: PromoFilter) =>
  filter === 'all' ||
  (filter === 'available' ? p.state !== 'finished' && !p.joined : shownState(p) === filter);

function PromoCard({ promo }: { promo: Promo }) {
  const { t } = useTranslation(['loyalty', 'common']);
  const merchantId = useMerchantId();
  const { access } = useSession();
  const invalidate = [loyaltyKeys.promos(merchantId)];
  const join = useAction(() => loyaltyApi.join(merchantId, promo.id), {
    invalidate,
    success: t('toast.joined', { title: promo.title }),
  });
  const leave = useAction(() => loyaltyApi.leave(merchantId, promo.id), {
    invalidate,
    success: t('toast.left', { title: promo.title }),
  });
  const state = shownState(promo);
  const facts: { key: 'product' | 'rate' | 'terminals' | 'sales'; value: string | number }[] = [
    { key: 'product', value: t(`common:product.${promo.product}`) },
    { key: 'rate', value: promo.ratePercent === null ? t('fact.rateSame') : `${promo.ratePercent}%` },
  ];
  if (promo.joined) facts.push({ key: 'terminals', value: promo.terminals });
  if (promo.sales) {
    const { count, turnover } = promo.sales;
    facts.push({
      key: 'sales',
      value: `${formatNumber(count)} · ${formatMoney(turnover, t('common:currency'))}`,
    });
  }

  return (
    <Card
      className={styles.promo}
      styles={{ body: { display: 'flex', flexDirection: 'column', gap: 12, height: '100%' } }}
    >
      <Flex gap={8} align="center" wrap>
        <Pill tone={TONES[state]}>{t(`state.${state}`)}</Pill>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('period', { from: formatDate(promo.startsAt), to: formatDate(promo.endsAt) })}
        </Typography.Text>
      </Flex>
      <div>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {promo.hook}
        </Typography.Title>
        <Typography.Text strong>{promo.title}</Typography.Text>
      </div>
      <Typography.Text type="secondary">{promo.description}</Typography.Text>
      <div className={styles.facts}>
        {facts.map((f) => (
          <div key={f.key}>
            <span className="muted">{t(`fact.${f.key}`)}</span>
            <b>{f.value}</b>
          </div>
        ))}
      </div>
      {access.isOwner && promo.state !== 'finished' && (
        <Flex gap={8} style={{ marginTop: 'auto' }}>
          {promo.joined ? (
            <ConfirmButton
              danger
              confirm={t('leaveConfirm', { title: promo.title })}
              onConfirm={() => leave.mutate(undefined)}
              loading={leave.isPending}
            >
              {t('leave')}
            </ConfirmButton>
          ) : (
            <Button type="primary" loading={join.isPending} onClick={() => join.mutate(undefined)}>
              {t('join')}
            </Button>
          )}
        </Flex>
      )}
    </Card>
  );
}

/** Filter tabs and promo cards. */
function PromoBoard() {
  const { t } = useTranslation('loyalty');
  const merchantId = useMerchantId();
  const [filters, setFilters] = useUrlFilters(DEFAULT_FILTERS);
  const preview = useComingSoonPreview();
  const query = useQuery({ ...loyaltyQueries.promos(merchantId), enabled: !preview });

  return (
    <Flex vertical gap={16}>
      <Segmented<PromoFilter>
        value={filters.filter}
        onChange={(filter) => setFilters({ filter })}
        options={PROMO_FILTERS.map((f) => ({
          value: f,
          label: `${t(`filter.${f}`)} · ${query.data?.counts[f] ?? 0}`,
        }))}
        style={{ alignSelf: 'flex-start', maxWidth: '100%', overflowX: 'auto' }}
      />
      <QueryState query={query}>
        {(data) => {
          const shown = data.items.filter((p) => matches(p, filters.filter));
          return shown.length ? (
            <Row gutter={[16, 16]}>
              {shown.map((p) => (
                <Col key={p.id} xs={24} lg={12} xxl={8}>
                  <PromoCard promo={p} />
                </Col>
              ))}
            </Row>
          ) : (
            <Card>
              <Empty
                image={<GiftOutlined style={{ fontSize: 40, color: 'var(--color-text-muted)' }} />}
                description={t('empty')}
              />
            </Card>
          );
        }}
      </QueryState>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('promos.note')}
      </Typography.Text>
    </Flex>
  );
}

/** «Акции»: UZCARD campaigns the merchant joins in one click, for every terminal with the product; not launched yet. */
export function PromosPage() {
  const { t } = useTranslation('loyalty');
  return (
    <div className="page">
      <PageHeader title={t('promos.title')} description={t('promos.subtitle')} />
      <ComingSoon>
        <PromoBoard />
      </ComingSoon>
    </div>
  );
}
