import { PageHeader } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { SalesDashboard } from '@/features/home/components/SalesDashboard';
import { ComingSoon } from '@/shared/ui/ComingSoon';

/** «Аналитика»: the installment sales dashboard, on its own page; not launched yet. */
export function AnalyticsPage() {
  const { t } = useTranslation('loyalty');
  return (
    <div className="page">
      <PageHeader title={t('analytics.title')} description={t('analytics.subtitle')} />
      <ComingSoon>
        <SalesDashboard />
      </ComingSoon>
    </div>
  );
}
