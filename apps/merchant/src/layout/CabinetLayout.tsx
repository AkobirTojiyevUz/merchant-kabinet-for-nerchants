import { BellOutlined, LogoutOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import {
  AppShell,
  BrandMark,
  LanguageSwitch,
  PHONE_QUERY,
  ThemeSwitch,
  useMediaQuery,
  UserMenu,
  type NavGroup,
  type NavItem,
} from '@uzcard/ui';
import { Badge, Button, Flex, Tooltip } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { cabinetPath, NAV_GROUP_ORDER, SECTIONS, type SectionKey } from '@/app/sections';
import { features } from '@/config/env';
import { useActionableCount } from '@/features/notifications/useActionableCount';
import { SupportChat } from '@/features/support/SupportChat';
import { useSession } from '@/shared/session/useSession';
import { EntitySwitcher } from './EntitySwitcher';
import { MerchantBanner } from './MerchantBanner';

function useNav(notifications: number | undefined): NavGroup[] {
  const { t } = useTranslation('common');
  const { access, merchant } = useSession();

  return useMemo(() => {
    const counters = { notifications, terminalsAttention: merchant?.counters.terminalsAttention };
    const visible = SECTIONS.filter((s) => s.visible(access));
    return NAV_GROUP_ORDER.map((group) => ({
      key: group,
      title: group === 'main' ? undefined : t(`navGroup.${group}`),
      items: visible
        .filter((s) => (access.scoped ? (s.group.scoped ?? s.group.full) : s.group.full) === group)
        .map((s) => {
          const badge = (s.badge && counters[s.badge]) || undefined;
          return {
            path: `/cabinet/${s.path}`,
            icon: s.icon,
            hue: s.hue,
            label: t(`nav.${access.scoped && s.scopedLabel ? s.scopedLabel : s.key}`),
            badge,
            badgeTitle: badge && s.badge ? t(`badgeTitle.${s.badge}`, { count: badge }) : undefined,
          };
        }),
    })).filter((g) => g.items.length);
  }, [access, merchant, notifications, t]);
}

/** Everyday sections, in the order of the phone's bottom bar; the rest stay in «Меню». */
const PHONE_TABS: SectionKey[] = ['home', 'operations', 'terminals', 'branches'];

/** The bottom bar uses the short section names, also for branch staff. */
function usePhoneTabs(nav: NavGroup[]): NavItem[] {
  const { t } = useTranslation('common');
  return useMemo(() => {
    const items = nav.flatMap((g) => g.items);
    return PHONE_TABS.flatMap((key) => {
      const item = items.find((i) => i.path === cabinetPath(key));
      return item ? [{ ...item, label: t(`nav.${key}`) }] : [];
    });
  }, [nav, t]);
}

export function CabinetLayout() {
  const { t } = useTranslation(['common', 'ui']);
  const navigate = useNavigate();
  const { me, membership, merchant, access, signOut } = useSession();
  const actionable = useActionableCount();
  const nav = useNav(actionable);
  const phoneTabs = usePhoneTabs(nav);
  const phone = useMediaQuery(PHONE_QUERY);

  const role = membership?.systemRole ? t(`role.${membership.systemRole}`) : (membership?.roleName ?? '');
  const support = merchant?.support;

  return (
    <AppShell
      brand={<BrandMark title={t('app.name')} subtitle={role} />}
      nav={nav}
      phoneTabs={phoneTabs}
      phoneTools={
        <>
          <LanguageSwitch />
          <ThemeSwitch />
        </>
      }
      headerStart={<EntitySwitcher />}
      headerEnd={
        <Flex align="center" gap={12}>
          {/* a phone has them in the menu, so the company name fits here */}
          {!phone && (
            <>
              <ThemeSwitch />
              <LanguageSwitch />
            </>
          )}
          {!access.scoped && (
            <Tooltip title={actionable ? t('header.notificationsAction', { count: actionable }) : undefined}>
              <Badge dot={!!actionable} offset={[-6, 6]}>
                <Button
                  icon={<BellOutlined />}
                  aria-label={
                    actionable
                      ? t('header.notificationsAction', { count: actionable })
                      : t('header.notifications')
                  }
                  onClick={() => void navigate(cabinetPath('notifications'))}
                />
              </Badge>
            </Tooltip>
          )}
          {me && (
            <UserMenu
              name={me.shortName}
              caption={role}
              menu={{
                items: [
                  { key: 'account', icon: <SafetyCertificateOutlined />, label: t('nav.account') },
                  { type: 'divider' },
                  { key: 'logout', icon: <LogoutOutlined />, label: t('ui:actions.logout'), danger: true },
                ],
                onClick: ({ key }) => {
                  if (key === 'account') void navigate(cabinetPath('account'));
                  else void signOut().then(() => navigate('/login'));
                },
              }}
            />
          )}
        </Flex>
      }
      siderFooter={
        support && (
          <>
            <div>{t('support.title', { hours: support.hours })}</div>
            <div style={{ color: 'var(--color-text)', fontWeight: 600 }}>{support.phone}</div>
            <div>{t('support.telegram', { handle: support.telegram })}</div>
          </>
        )
      }
      banner={<MerchantBanner />}
    >
      <Outlet />
      {features.supportChat && <SupportChat />}
    </AppShell>
  );
}
