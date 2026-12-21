import { MenuOutlined } from '@ant-design/icons';
import { Badge, Button, Drawer, Grid, Layout, Menu, type MenuProps } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { SIDER_WIDTH } from '../theme/createTheme';
import styles from './AppShell.module.css';

export interface NavItem {
  path: string;
  icon: ReactNode;
  label: ReactNode;
  badge?: number;
  /** What the badge counts, shown on hover (e.g. «needs an action», not «unread»). */
  badgeTitle?: string;
}

export interface NavGroup {
  key: string;
  /** Small heading above the group; omit for the first, untitled group. */
  title?: ReactNode;
  items: NavItem[];
}

/** Logo and product name: in the sidebar, or in a public page header where a phone keeps only the logo. */
export function BrandMark({
  title,
  subtitle,
  variant = 'sider',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  variant?: 'sider' | 'public';
}) {
  return (
    <div className={variant === 'public' ? `${styles.brand} ${styles.brandPublic}` : styles.brand}>
      <span className={styles.logo} aria-hidden>
        U
      </span>
      <div className={styles.brandText}>
        <div className={styles.brandTitle}>{title}</div>
        {subtitle && <div className={styles.brandSub}>{subtitle}</div>}
      </div>
    </div>
  );
}

/** The nav item the path belongs to: the longest matching path wins (`/branches/new` → `/branches`). */
function activePath(groups: NavGroup[], pathname: string) {
  return groups
    .flatMap((g) => g.items)
    .map((i) => i.path)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];
}

function SideNav({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const items = useMemo<MenuProps['items']>(() => {
    const toItem = (item: NavItem) => ({
      key: item.path,
      icon: item.icon,
      label: (
        <span className={styles.itemLabel}>
          <span>{item.label}</span>
          {!!item.badge && (
            <Badge count={item.badge} size="small" title={item.badgeTitle} className={styles.counter} />
          )}
        </span>
      ),
    });
    return groups.map((group) => ({
      type: 'group' as const,
      key: group.key,
      label: group.title,
      children: group.items.map(toItem),
    }));
  }, [groups]);

  const selected = activePath(groups, pathname);

  return (
    <Menu
      mode="inline"
      items={items}
      selectedKeys={selected ? [selected] : []}
      onClick={({ key }) => {
        void navigate(key);
        onNavigate?.();
      }}
    />
  );
}

interface Props {
  brand: ReactNode;
  nav: NavGroup[];
  /** Left part of the header (search, organisation switcher). */
  headerStart?: ReactNode;
  /** Right part of the header (language, notifications, profile). */
  headerEnd?: ReactNode;
  /** Bottom of the sidebar (support contacts). */
  siderFooter?: ReactNode;
  /** Above the page content, full width (global banners). */
  banner?: ReactNode;
  children: ReactNode;
}

/** Sidebar + header layout shared by all cabinets; collapses to a drawer below `xl` so tablets keep the full width for tables. */
export function AppShell({ brand, nav, headerStart, headerEnd, siderFooter, banner, children }: Props) {
  const { t } = useTranslation('ui');
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const compact = !screens.xl;

  const sider = (onNavigate?: () => void) => (
    <div className={styles.siderInner}>
      <div className={styles.siderBrand}>{brand}</div>
      <nav className={styles.nav}>
        <SideNav groups={nav} onNavigate={onNavigate} />
      </nav>
      {siderFooter && <div className={styles.siderFooter}>{siderFooter}</div>}
    </div>
  );

  return (
    <Layout className={styles.root}>
      {!compact && (
        <Layout.Sider width={SIDER_WIDTH} className={styles.sider}>
          {sider()}
        </Layout.Sider>
      )}

      <Drawer
        open={compact && drawerOpen}
        placement="left"
        size={SIDER_WIDTH + 16}
        closable={false}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        {sider(() => setDrawerOpen(false))}
      </Drawer>

      <Layout>
        <Layout.Header className={styles.header}>
          {compact && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              aria-label={t('actions.openMenu')}
              onClick={() => setDrawerOpen(true)}
            />
          )}
          {headerStart}
          <div className={styles.headerEnd}>{headerEnd}</div>
        </Layout.Header>
        <Layout.Content>
          {banner && <div className={styles.banner}>{banner}</div>}
          {children}
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
