import { useQueryClient } from '@tanstack/react-query';
import { ErrorScreen, feedback, PageHeader, useAction } from '@uzcard/ui';
import { Alert, Button, Flex, Skeleton } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { terminalQueries, terminalsApi } from '@/features/terminals/api';
import { NewTerminalsModal } from '@/features/terminals/components/NewTerminals';
import { ReviewModal } from '@/features/terminals/components/ReviewModal';
import { useTerminalRights } from '@/features/terminals/hooks';
import { canConnect } from '@/features/terminals/status';
import type { ChangeRequest } from '@/features/terminals/types';
import { ComingSoon } from '@/shared/ui/ComingSoon';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { useMerchantId } from '@/shared/session/useSession';
import { isInstallment, type ProductCode } from '@/shared/types/domain';
import { IslamicConnect } from './components/IslamicConnect';
import { ProductTerminals } from './components/ProductTerminals';
import { ProductPitch } from './components/ProductPitch';
import { hasOfferStep, isConnected, isLegacyCode, productBySlug, productSlug } from './paths';
import { ProductMark } from './ProductsPage';
import { useProductData } from './useProductData';

/** Products shown to merchants but not launched yet: the page stays behind «Скоро». */
const COMING_SOON: readonly ProductCode[] = ['islamic'];

function ProductView({ code }: { code: ProductCode }) {
  const { t } = useTranslation(['products', 'common']);
  const rights = useTerminalRights();
  const { info, summary, aggregate, terminals, branches, totals, unavailable, loading } =
    useProductData(code);
  const navigate = useNavigate();
  /** A signed change ends the work on this page: back to the products. */
  const leave = () => void navigate('/cabinet/products');
  const [wizard, setWizard] = useState(false);
  const [review, setReview] = useState<ChangeRequest | null>(null);
  const [freshOpen, setFreshOpen] = useState(false);
  const merchantId = useMerchantId();
  const queryClient = useQueryClient();
  /** Asks the acquirer for new terminals first: the list on the page may be older than what it has. */
  const search = useAction(async () => {
    await terminalsApi.sync(merchantId);
    const [list, fresh] = await Promise.all([
      queryClient.query({ ...terminalQueries.list(merchantId), staleTime: 0 }),
      queryClient.query({ ...terminalQueries.fresh(merchantId), staleTime: 0 }),
    ]);
    return { items: list.items, fresh: fresh.items.length };
  });

  if (loading || !info) return <Skeleton active paragraph={{ rows: 8 }} />;

  const connected = isConnected(code, summary, totals);
  const showWizard = hasOfferStep(code) && (!connected || wizard);
  const comingSoon = COMING_SOON.includes(code);

  const addTerminals = () =>
    search.mutate(undefined, {
      onSuccess: ({ items, fresh }) => {
        const tids = items.filter((x) => canConnect(x, code)).map((x) => x.tid);
        if (fresh) setFreshOpen(true);
        else if (tids.length) setReview({ action: 'connect', product: code, tids });
        else feedback.info(t('allConnected'));
      },
    });

  const tableAction =
    rights.change &&
    !unavailable &&
    (hasOfferStep(code) ? (
      <Button onClick={() => setWizard(true)}>{t('table.connectOthers')}</Button>
    ) : (
      <Button loading={search.isPending} onClick={addTerminals}>
        {t('addTerminals')}
      </Button>
    ));

  const table = (
    <ProductTerminals
      product={code}
      terminals={terminals}
      branches={branches}
      totals={totals}
      unavailable={unavailable}
      extra={tableAction}
      onDone={leave}
    />
  );

  const body = unavailable ? (
    <>
      <Alert
        type="warning"
        showIcon
        title={t('unavailable.category')}
        description={totals.connected > 0 && t('unavailable.kept')}
      />
      {connected && table}
    </>
  ) : showWizard ? (
    <IslamicConnect info={info} terminals={terminals} more={connected} onDone={leave} />
  ) : (
    <>
      {isInstallment(info.code) && <ProductPitch info={{ ...info, code: info.code }} />}
      {table}
    </>
  );

  return (
    <>
      <PageHeader
        back={{ to: '/cabinet/products', label: t('back') }}
        title={
          <Flex align="center" gap={12}>
            <ProductMark code={code} />
            {t(`common:product.${code}`)}
          </Flex>
        }
        meta={!comingSoon && aggregate && <StatusBadge group="productAggregate" value={aggregate} />}
        description={
          hasOfferStep(code)
            ? t(`description.${code}`)
            : t(`headline.${code}`, { active: totals.active, total: totals.total })
        }
      />

      {comingSoon ? (
        <ComingSoon>
          <Flex vertical gap={16}>
            {body}
          </Flex>
        </ComingSoon>
      ) : (
        body
      )}
      <ReviewModal request={review} onClose={() => setReview(null)} onDone={leave} />
      <NewTerminalsModal
        open={freshOpen}
        product={code}
        branches={branches}
        onClose={() => setFreshOpen(false)}
      />
    </>
  );
}

export function ProductPage() {
  const { slug } = useParams();
  if (isLegacyCode(slug)) return <Navigate to={`../${productSlug(slug)}`} relative="path" replace />;
  const code = productBySlug(slug);
  return <div className="page">{code ? <ProductView code={code} /> : <ErrorScreen kind="notFound" />}</div>;
}
