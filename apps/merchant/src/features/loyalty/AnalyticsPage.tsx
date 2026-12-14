import { PageHeader } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { SalesDashboard } from '@/features/home/components/SalesDashboard';

/** «Аналитика»: the installment sales dashboard, on its own page. */
export function AnalyticsPage() {
  const { t } = useTranslation('loyalty');
  return (
    <div className="page">
      <PageHeader title={t('analytics.title')} description={t('analytics.subtitle')} />
      <SalesDashboard />
    </div>
  );
}
