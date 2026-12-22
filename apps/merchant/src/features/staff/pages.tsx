import { PageHeader } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { OwnerTab } from './components/OwnerTab';
import { RolesTab } from './components/RolesTab';
import { StaffLog } from './components/StaffLog';

export function RolesPage() {
  const { t } = useTranslation('staff');
  return (
    <div className="page">
      <PageHeader title={t('pages.roles.title')} description={t('pages.roles.description')} />
      <RolesTab />
    </div>
  );
}

export function StaffLogPage() {
  const { t } = useTranslation('staff');
  return (
    <div className="page">
      <PageHeader title={t('pages.log.title')} description={t('pages.log.description')} />
      <StaffLog />
    </div>
  );
}

export function OwnerPage() {
  const { t } = useTranslation('staff');
  return (
    <div className="page">
      <PageHeader title={t('pages.owner.title')} description={t('pages.owner.description')} />
      <OwnerTab />
    </div>
  );
}
