import { PageHeader } from '@uzcard/ui';
import { Button, Card, Flex, Skeleton, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import type { ProductTotals } from '@/features/terminals/status';
import { hasOfferStep, isConnected, productSlug } from './paths';
import type { ProductSummary } from './types';
import { useProductData } from './useProductData';
import styles from './products.module.css';

type Fact = { key: string; label: string; value: string };

function useFacts() {
  const { t } = useTranslation('products');

  return (code: ProductCode, totals: ProductTotals, summary: ProductSummary | undefined): Fact[] => {
    const state = {
      key: 'state',
      label: t('fact.state'),
      value: totals.error
        ? t('fact.errors', { count: totals.error })
        : totals.suspended
          ? t('fact.suspended', { count: totals.suspended })
          : t('fact.noErrors'),
    };
    // Products without a separate offer step: just how many terminals work.
    if (!hasOfferStep(code)) {
      return [
        {
          key: 'terminals',
          label: t('fact.terminals'),
          value: t('fact.working', { active: totals.active, total: totals.total }),
        },
        state,
        {
          key: 'more',
          label: t('fact.more'),
          value: totals.rejected ? t('fact.rejected', { count: totals.rejected }) : '—',
        },
      ];
    }
    return [
      {
        key: 'terminals',
        label: t('fact.terminals'),
        value: totals.connected
          ? t('fact.connected', { count: totals.connected })
          : t('fact.suitable', { count: totals.suitable }),
      },
      {
        key: 'offer',
        label: t('fact.offer'),
        value: summary?.offerSigned
          ? t('fact.offerSigned', { version: summary.offerVersion })
          : t('fact.offerOnConnect'),
      },
      state,
    ];
  };
}

const MARKS: Record<ProductCode, string> = { bnpl: 'U', islamic: 'E', tezqr: 'Q' };

export function ProductMark({ code }: { code: ProductCode }) {
  return <span className={`${styles.mark} ${styles[code]}`}>{MARKS[code]}</span>;
}

function ProductCard({ code }: { code: ProductCode }) {
  const { t } = useTranslation(['products', 'common']);
  const navigate = useNavigate();
  const facts = useFacts();
  const { summary, aggregate, totals, unavailable, loading } = useProductData(code);
  const connected = isConnected(code, summary, totals);
  // nothing to open and nothing to connect
  const closed = unavailable && !totals.connected;

  return (
    <Card className={styles.card}>
      {loading ? (
        <Skeleton active />
      ) : (
        <Flex vertical gap={16} style={{ height: '100%' }}>
          <Flex align="center" gap={12}>
            <ProductMark code={code} />
            <Typography.Title level={4} style={{ margin: 0, flex: 1 }}>
              {t(`common:product.${code}`)}
            </Typography.Title>
            {aggregate && <StatusBadge group="productAggregate" value={aggregate} />}
          </Flex>
          <Typography.Text type="secondary">{t(`description.${code}`)}</Typography.Text>
          <div className={styles.facts}>
            {facts(code, totals, summary).map((f) => (
              <div key={f.key} className={styles.fact}>
                <span className="muted">{f.label}</span>
                <b>{f.value}</b>
              </div>
            ))}
          </div>
          <Flex vertical gap={12} className={styles.cardAction}>
            {summary?.unavailableReason === 'category' && (
              <Typography.Text type="warning">{t('unavailable.category')}</Typography.Text>
            )}
            <Button type="primary" block disabled={closed} onClick={() => void navigate(productSlug(code))}>
              {connected && !closed ? t('open') : t('connect')}
            </Button>
          </Flex>
        </Flex>
      )}
    </Card>
  );
}

export function ProductsPage() {
  const { t } = useTranslation('products');
  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className={styles.cards}>
        {PRODUCTS.map((code) => (
          <ProductCard key={code} code={code} />
        ))}
      </div>
    </div>
  );
}
