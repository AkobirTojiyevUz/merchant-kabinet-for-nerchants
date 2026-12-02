import { PlusOutlined } from '@ant-design/icons';
import { Button, Tabs } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AgentsTab } from './AgentsTab';
import { BanksTab } from './BanksTab';
import { PageHeader, useUrlFilters } from '@uzcard/ui';

const TABS = { agents: AgentsTab, banks: BanksTab };
type TabKey = keyof typeof TABS;

export function PartnersPage() {
  const { t } = useTranslation('partners');
  const [{ tab }, setFilters] = useUrlFilters({ tab: 'agents' });
  const [creating, setCreating] = useState(false);
  const active: TabKey = tab === 'banks' ? 'banks' : 'agents';

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
            {t(`${active}.create`)}
          </Button>
        }
      />
      <Tabs
        activeKey={active}
        onChange={(key) => {
          setCreating(false);
          setFilters({ tab: key });
        }}
        items={(Object.keys(TABS) as TabKey[]).map((key) => {
          const Tab = TABS[key];
          return {
            key,
            label: t(`tabs.${key}`),
            children: <Tab creating={creating && key === active} onCloseCreate={() => setCreating(false)} />,
          };
        })}
      />
    </div>
  );
}
