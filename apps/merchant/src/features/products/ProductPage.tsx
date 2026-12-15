import { ErrorScreen, feedback, PageHeader } from '@uzcard/ui';
import { Button, Flex, Skeleton } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { ReviewModal } from '@/features/terminals/components/ReviewModal';
import { useTerminalRights } from '@/features/terminals/hooks';
import { isMccRejected } from '@/features/terminals/status';
import type { ChangeRequest } from '@/features/terminals/types';
import { ComingSoon } from '@/shared/ui/ComingSoon';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { ProductCode } from '@/shared/types/domain';
import { IslamicConnect } from './components/IslamicConnect';
import { ProductTerminals } from './components/ProductTerminals';
import { ProductPitch } from './components/ProductPitch';
import { isLegacyCode, productBySlug, productSlug } from './paths';
import { ProductMark } from './ProductsPage';
import { useProductData } from './useProductData';

/** Products shown to merchants but not launched yet: the page stays behind «Скоро». */
const COMING_SOON: readonly ProductCode[] = ['islamic'];

function ProductView({ code }: { code: ProductCode }) {
  const { t } = useTranslation(['products', 'common']);
  const rights = useTerminalRights();
  const { info, summary, terminals, branches, totals, loading } = useProductData(code);
  const [wizard, setWizard] = useState(false);
  const [review, setReview] = useState<ChangeRequest | null>(null);

  if (loading || !info) return <Skeleton active paragraph={{ rows: 8 }} />;

  const connected = code === 'uzcard' || (!!summary?.offerSigned && totals.connected > 0);
  const showWizard = code === 'islamic' && (!connected || wizard);
  const comingSoon = COMING_SOON.includes(code);

  const addTerminals = () => {
    const tids = terminals.filter((x) => !x.products[code] && !isMccRejected(x)).map((x) => x.tid);
    if (!tids.length) feedback.info(t('allConnected'));
    else setReview({ action: 'connect', product: code, tids });
  };

  const tableAction =
    rights.change &&
    (code === 'uzcard' ? (
      <Button onClick={addTerminals}>{t('addTerminals')}</Button>
    ) : (
      <Button onClick={() => setWizard(true)}>{t('table.connectOthers')}</Button>
    ));

  const body = showWizard ? (
    <IslamicConnect info={info} terminals={terminals} more={connected} onDone={() => setWizard(false)} />
  ) : (
    <>
      <ProductPitch info={info} />
      <ProductTerminals
        product={code}
        terminals={terminals}
        branches={branches}
        totals={totals}
        extra={tableAction}
      />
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
        meta={!comingSoon && summary && <StatusBadge group="productAggregate" value={summary.aggregate} />}
        description={
          code === 'uzcard'
            ? t('headline', { active: totals.active, total: totals.total })
            : t('description.islamic')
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
      <ReviewModal request={review} onClose={() => setReview(null)} />
    </>
  );
}

export function ProductPage() {
  const { slug } = useParams();
  if (isLegacyCode(slug)) return <Navigate to={`../${productSlug(slug)}`} relative="path" replace />;
  const code = productBySlug(slug);
  return <div className="page">{code ? <ProductView code={code} /> : <ErrorScreen kind="notFound" />}</div>;
}
