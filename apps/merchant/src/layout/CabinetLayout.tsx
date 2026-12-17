import { BellOutlined, LogoutOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { AppShell, BrandMark, LanguageSwitch, UserMenu, type NavGroup } from '@uzcard/ui';
import { Badge, Button, Flex } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { cabinetPath, NAV_GROUP_ORDER, SECTIONS } from '@/app/sections';
import { features } from '@/config/env';
import { SupportChat } from '@/features/support/SupportChat';
import { useSession } from '@/shared/session/useSession';
import { EntitySwitcher } from './EntitySwitcher';
import { MerchantBanner } from './MerchantBanner';

function useNav(): NavGroup[] {
  const { t } = useTranslation('common');
  const { access, merchant } = useSession();

  return useMemo(() => {
    const visible = SECTIONS.filter((s) => s.visible(access));
    return NAV_GROUP_ORDER.map((group) => ({
      key: group,
      title: group === 'main' ? undefined : t(`navGroup.${group}`),
      items: visible
        .filter((s) => (access.scoped ? (s.group.scoped ?? s.group.full) : s.group.full) === group)
        .map((s) => ({
          path: `/cabinet/${s.path}`,
          icon: s.icon,
          label: t(`nav.${access.scoped && s.scopedLabel ? s.scopedLabel : s.key}`),
          badge: (s.badge && merchant?.counters[s.badge]) ?? undefined,
        })),
    })).filter((g) => g.items.length);
  }, [access, merchant, t]);
}

export function CabinetLayout() {
  const { t } = useTranslation(['common', 'ui']);
  const navigate = useNavigate();
  const { me, membership, merchant, access, signOut } = useSession();
  const nav = useNav();

  const role = membership?.systemRole ? t(`role.${membership.systemRole}`) : (membership?.roleName ?? '');
  const support = merchant?.support;

  return (
    <AppShell
      brand={<BrandMark title={t('app.name')} subtitle={role} />}
      nav={nav}
      headerStart={<EntitySwitcher />}
      headerEnd={
        <Flex align="center" gap={12}>
          <LanguageSwitch />
          {!access.scoped && (
            <Badge dot={!!merchant?.counters.notifications} offset={[-6, 6]}>
              <Button
                icon={<BellOutlined />}
                aria-label={t('header.notifications')}
                onClick={() => void navigate(cabinetPath('notifications'))}
              />
            </Badge>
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
            <div style={{ color: 'var(--color-surface)', fontWeight: 600 }}>{support.phone}</div>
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
