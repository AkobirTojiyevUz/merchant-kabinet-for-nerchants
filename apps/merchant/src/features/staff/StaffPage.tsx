import { PlusOutlined } from '@ant-design/icons';
import { PageHeader, useUrlFilters } from '@uzcard/ui';
import { Button, Tabs } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Member } from './api';
import { MembersTab } from './components/MembersTab';
import { OwnerTab } from './components/OwnerTab';
import { RolesTab } from './components/RolesTab';
import { StaffLog } from './components/StaffLog';

const TABS = ['members', 'roles', 'log', 'owner'] as const;
type Tab = (typeof TABS)[number];
const DEFAULTS = { tab: 'members' };

export function StaffPage() {
  const { t } = useTranslation('staff');
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [drawer, setDrawer] = useState<Member | 'new' | null>(null);
  const tab = (TABS.includes(filters.tab as Tab) ? filters.tab : 'members') as Tab;

  const content: Record<Tab, ReactNode> = {
    members: <MembersTab drawer={drawer} setDrawer={setDrawer} />,
    roles: <RolesTab />,
    log: <StaffLog />,
    owner: <OwnerTab />,
  };

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setFilters({ tab: 'members' });
              setDrawer('new');
            }}
          >
            {t('invite')}
          </Button>
        }
      />
      <Tabs
        activeKey={tab}
        onChange={(key) => setFilters({ tab: key })}
        items={TABS.map((key) => ({ key, label: t(`tabs.${key}`), children: content[key] }))}
      />
    </div>
  );
}
