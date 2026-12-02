import { useQuery } from '@tanstack/react-query';
import { AppShell, BrandMark, LanguageSwitch, unwrap, type NavGroup } from '@uzcard/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { SECTIONS, type CounterKey } from '@/app/sections';
import { http } from '@/shared/api';
import { useAuth } from '@/shared/auth/useAuth';
import { GlobalSearch } from './GlobalSearch';
import { UserMenu } from './UserMenu';

const countersQuery = {
  queryKey: ['navigation', 'counters'],
  queryFn: () => unwrap(http.get<Record<CounterKey, number>>('/navigation/counters')),
  refetchInterval: 60_000,
};

export function AppLayout() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const { data: counters } = useQuery(countersQuery);

  const nav = useMemo<NavGroup[]>(
    () => [
      {
        key: 'main',
        items: SECTIONS.filter((s) => can(s.permission)).map((s) => ({
          path: s.path,
          icon: s.icon,
          label: t(`nav.${s.key}`),
          badge: s.counter ? counters?.[s.counter] : undefined,
        })),
      },
    ],
    [can, counters, t],
  );

  return (
    <AppShell
      brand={<BrandMark title={t('app.name')} subtitle={t('app.product')} />}
      nav={nav}
      headerStart={<GlobalSearch />}
      headerEnd={
        <>
          <LanguageSwitch />
          <UserMenu />
        </>
      }
    >
      <Outlet />
    </AppShell>
  );
}
