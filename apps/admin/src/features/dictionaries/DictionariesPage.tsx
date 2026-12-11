import { Tabs } from 'antd';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { CategoriesTab } from './tabs/CategoriesTab';
import { InnTab } from './tabs/InnTab';
import { MccTab } from './tabs/MccTab';
import { OffersTab } from './tabs/OffersTab';
import { ProductsTab } from './tabs/ProductsTab';
import { TemplatesTab } from './tabs/TemplatesTab';
import { PageHeader, useUrlFilters } from '@uzcard/ui';

const TABS = {
  offers: OffersTab,
  products: ProductsTab,
  categories: CategoriesTab,
  mcc: MccTab,
  inn: InnTab,
  templates: TemplatesTab,
} satisfies Record<string, ComponentType>;

type TabKey = keyof typeof TABS;

const isTab = (key: string): key is TabKey => key in TABS;

export function DictionariesPage() {
  const { t } = useTranslation('dictionaries');
  const [{ tab }, setFilters] = useUrlFilters({ tab: 'offers' });
  const active: TabKey = isTab(tab) ? tab : 'offers';

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      <Tabs
        activeKey={active}
        onChange={(key) => setFilters({ tab: key })}
        destroyOnHidden
        items={(Object.entries(TABS) as [TabKey, ComponentType][]).map(([key, Tab]) => ({
          key,
          label: t(`tabs.${key}`),
          children: <Tab />,
        }))}
      />
    </div>
  );
}
