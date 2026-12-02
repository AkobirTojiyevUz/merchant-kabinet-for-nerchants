import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { staffQueries } from './api';
import { AuditTab } from './AuditTab';
import { RolesTab } from './RolesTab';
import { UsersTab } from './UsersTab';
import { PageHeader, useUrlFilters } from '@uzcard/ui';

const TAB_FILTER = { tab: 'users' };

export function StaffPage() {
  const { t } = useTranslation('staff');
  const { can } = useAuth();
  const [{ tab }, setFilters] = useUrlFilters(TAB_FILTER);
  const staff = useQuery(staffQueries.list());

  const tabs = [
    { key: 'users', label: t('tabs.users'), children: <UsersTab query={staff} /> },
    { key: 'roles', label: t('tabs.roles'), children: <RolesTab staff={staff.data ?? []} /> },
    ...(can('audit.view')
      ? [{ key: 'audit', label: t('tabs.audit'), children: <AuditTab staff={staff.data ?? []} /> }]
      : []),
  ];

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      <Tabs activeKey={tab} onChange={(key) => setFilters({ tab: key })} items={tabs} destroyOnHidden />
    </div>
  );
}
