import { MenuOutlined } from '@ant-design/icons';
import { Badge, Button, Drawer, Flex, Grid, Layout, Menu, type MenuProps } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import styles from './AppShell.module.css';

export interface NavItem {
  path: string;
  icon: ReactNode;
  label: ReactNode;
  badge?: number;
}

export interface NavGroup {
  key: string;
  /** Small caps heading above the group; omit for the first, untitled group. */
  title?: ReactNode;
  items: NavItem[];
}

/** Logo and product name: `chrome` sits on the dark sidebar, `light` in a page header. */
export function BrandMark({
  title,
  subtitle,
  variant = 'chrome',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  variant?: 'chrome' | 'light';
}) {
  return (
    <div className={variant === 'light' ? `${styles.brand} ${styles.brandLight}` : styles.brand}>
      <span className={styles.logo} aria-hidden>
        U
      </span>
      <div>
        <div className={styles.brandTitle}>{title}</div>
        {subtitle && <div className={styles.brandSub}>{subtitle}</div>}
      </div>
    </div>
  );
}

function SideNav({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const items = useMemo<MenuProps['items']>(() => {
    const toItem = (item: NavItem) => ({
      key: item.path,
      icon: item.icon,
      label: (
        <Flex align="center" justify="space-between" gap={8}>
          {item.label}
          {!!item.badge && <Badge count={item.badge} size="small" className={styles.counter} />}
        </Flex>
      ),
    });
    return groups.map((group) =>
      group.title
        ? { type: 'group' as const, key: group.key, label: group.title, children: group.items.map(toItem) }
        : { type: 'group' as const, key: group.key, children: group.items.map(toItem) },
    );
  }, [groups]);

  const selected = groups
    .flatMap((g) => g.items)
    .map((i) => i.path)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <Menu
      theme="dark"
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
      {brand}
      <div className={styles.nav}>
        <SideNav groups={nav} onNavigate={onNavigate} />
      </div>
      {siderFooter && <div className={styles.siderFooter}>{siderFooter}</div>}
    </div>
  );

  return (
    <Layout className={styles.root}>
      {!compact && (
        <Layout.Sider width={264} className={styles.sider}>
          {sider()}
        </Layout.Sider>
      )}

      <Drawer
        open={compact && drawerOpen}
        placement="left"
        size={280}
        closable={false}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { padding: 0, background: 'var(--brand-chrome)' } }}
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
          <Flex align="center" gap={12} className={styles.headerEnd}>
            {headerEnd}
          </Flex>
        </Layout.Header>
        <Layout.Content>
          {banner && <div className={styles.banner}>{banner}</div>}
          {children}
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
