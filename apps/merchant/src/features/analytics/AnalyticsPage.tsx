import { PageHeader } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { SalesDashboard } from '@/features/home/components/SalesDashboard';
import { ComingSoon } from '@/shared/ui/ComingSoon';

/** «Аналитика»: the installment sales dashboard, on its own page; not launched yet. */
export function AnalyticsPage() {
  const { t } = useTranslation('analytics');
  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <ComingSoon>
        <SalesDashboard />
      </ComingSoon>
    </div>
  );
}
