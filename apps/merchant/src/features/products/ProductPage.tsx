import { ErrorScreen, feedback, PageHeader } from '@uzcard/ui';
import { Button, Flex, Skeleton } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ReviewModal } from '@/features/terminals/components/ReviewModal';
import { useTerminalRights } from '@/features/terminals/hooks';
import { isMccRejected } from '@/features/terminals/status';
import type { ChangeRequest } from '@/features/terminals/types';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { IslamicConnect } from './components/IslamicConnect';
import { ProductTerminals } from './components/ProductTerminals';
import { TermsCard } from './components/TermsCard';
import { ProductMark } from './ProductsPage';
import { useProductData } from './useProductData';

const isProduct = (code: string | undefined): code is ProductCode => PRODUCTS.includes(code as ProductCode);

function ProductView({ code }: { code: ProductCode }) {
  const { t } = useTranslation(['products', 'common']);
  const rights = useTerminalRights();
  const { info, summary, terminals, branches, totals, loading } = useProductData(code);
  const [wizard, setWizard] = useState(false);
  const [review, setReview] = useState<ChangeRequest | null>(null);

  if (loading || !info) return <Skeleton active paragraph={{ rows: 8 }} />;

  const connected = code === 'uzcard' || (!!summary?.offerSigned && totals.connected > 0);
  const showWizard = code === 'islamic' && (!connected || wizard);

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
        meta={summary && <StatusBadge group="productAggregate" value={summary.aggregate} />}
        description={
          code === 'uzcard'
            ? t('headline', { active: totals.active, total: totals.total })
            : t('description.islamic')
        }
      />

      {showWizard ? (
        <IslamicConnect info={info} terminals={terminals} more={connected} onDone={() => setWizard(false)} />
      ) : (
        <>
          {code === 'uzcard' && <TermsCard info={info} />}
          <ProductTerminals
            product={code}
            terminals={terminals}
            branches={branches}
            totals={totals}
            extra={tableAction}
          />
          {code === 'islamic' && <TermsCard info={info} />}
        </>
      )}
      <ReviewModal request={review} onClose={() => setReview(null)} />
    </>
  );
}

export function ProductPage() {
  const { code } = useParams();
  return (
    <div className="page">
      {isProduct(code) ? <ProductView code={code} /> : <ErrorScreen kind="notFound" />}
    </div>
  );
}
