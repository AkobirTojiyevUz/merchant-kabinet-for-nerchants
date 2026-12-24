import {
  CustomerServiceOutlined,
  DownOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { Badge, Button, Drawer, Grid, Layout, Menu, Popover, Tooltip, type MenuProps } from 'antd';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { hueStyle, SectionMark } from '../lib/hue';
import { useMediaQuery } from '../lib/useMediaQuery';
import { PHONE_QUERY, SIDER_COLLAPSED_WIDTH, SIDER_WIDTH } from '../theme/createTheme';
import type { Hue } from '../tokens/semantic';
import styles from './AppShell.module.css';

export interface NavItem {
  path: string;
  icon: ReactNode;
  /** Colour of the section: its menu icon and the mark by its page title. */
  hue?: Hue;
  label: ReactNode;
  badge?: number;
  /** What the badge counts, shown on hover (e.g. «needs an action», not «unread»). */
  badgeTitle?: string;
}

export interface NavGroup {
  key: string;
  /** Small heading above the group; omit for the first, untitled group. */
  title?: ReactNode;
  /** The heading folds the group; `closed` groups start folded. The user's own choice is remembered. */
  fold?: 'open' | 'closed';
  items: NavItem[];
}

const FOLDED_KEY = 'ui.nav.folded';

type Folded = Record<string, boolean>;

function readFolded(): Folded {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FOLDED_KEY) ?? '{}');
    return value && typeof value === 'object' ? (value as Folded) : {};
  } catch {
    return {};
  }
}

function saveFolded(value: Folded) {
  try {
    localStorage.setItem(FOLDED_KEY, JSON.stringify(value));
  } catch {
    // private mode: the choice lives until the page is closed
  }
}

const COLLAPSED_KEY = 'ui.nav.collapsed';

/** The menu narrowed to icons: the choice is remembered in this browser. */
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '0' : '1');
    } catch {
      // private mode: the choice lives until the page is closed
    }
  };
  return [collapsed, toggle] as const;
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

function SideNav({
  groups,
  collapsed = false,
  onNavigate,
}: {
  groups: NavGroup[];
  /** Icons only, the name of a section in its tooltip. */
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [folded, setFolded] = useState(readFolded);
  const selected = activePath(groups, pathname);

  // the group of the page just opened unfolds, so the current item is always in sight
  const [opened, setOpened] = useState<string>();
  if (selected !== opened) {
    setOpened(selected);
    const group = groups.find((g) => g.items.some((i) => i.path === selected));
    if (group?.fold) setFolded((prev) => ({ ...prev, [group.key]: false }));
  }

  const items = useMemo<MenuProps['items']>(() => {
    const toItem = (item: NavItem) => ({
      key: item.path,
      icon: item.icon,
      className: item.badge ? styles.waiting : undefined,
      style: item.hue && hueStyle(item.hue),
      label: (
        <span className={styles.itemLabel}>
          <span>{item.label}</span>
          {!!item.badge && (
            <Badge count={item.badge} size="small" title={item.badgeTitle} className={styles.counter} />
          )}
        </span>
      ),
    });
    const toHeading = (group: NavGroup, closed: boolean) => {
      const waiting = closed ? group.items.reduce((sum, item) => sum + (item.badge ?? 0), 0) : 0;
      return (
        <button
          type="button"
          className={styles.groupToggle}
          aria-expanded={!closed}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={() => {
            const choice = { [group.key]: !closed };
            setFolded({ ...folded, ...choice });
            // only the choice itself: a group unfolded by opening its page is not one
            saveFolded({ ...readFolded(), ...choice });
          }}
        >
          <span>{group.title}</span>
          {!!waiting && <Badge count={waiting} size="small" className={styles.counter} />}
          <DownOutlined className={styles.groupArrow} />
        </button>
      );
    };
    // icons have no headings to unfold a group with: every section is shown, a line parts the groups
    if (collapsed)
      return groups.flatMap<NonNullable<MenuProps['items']>[number]>((group, i) => [
        ...(i ? [{ type: 'divider' as const, key: group.key }] : []),
        ...group.items.map(toItem),
      ]);
    // the first group has no heading: its items sit at the top without an empty title line
    return groups.flatMap<NonNullable<MenuProps['items']>[number]>((group) => {
      if (!group.title) return group.items.map(toItem);
      const closed = !!group.fold && (folded[group.key] ?? group.fold === 'closed');
      return [
        {
          type: 'group' as const,
          key: group.key,
          label: group.fold ? toHeading(group, closed) : group.title,
          children: closed ? [] : group.items.map(toItem),
        },
      ];
    });
  }, [groups, folded, collapsed]);

  // a long menu scrolls: the current section is brought into sight when a page is opened by a link
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelector('.ant-menu-item-selected')?.scrollIntoView({ block: 'nearest' });
  }, [selected, collapsed]);

  return (
    <div ref={root}>
      <Menu
        mode="inline"
        inlineCollapsed={collapsed}
        items={items}
        selectedKeys={selected ? [selected] : []}
        onClick={({ key }) => {
          void navigate(key);
          onNavigate?.();
        }}
      />
    </div>
  );
}

/** The dot sits on the icon, not on the corner of the wide pill around it. */
const DOT_OFFSET: [number, number] = [-15, 5];

/** Phone navigation under the thumb: the main sections and the full menu. */
function BottomNav({
  tabs,
  active,
  menuBadge,
  onMenu,
}: {
  tabs: NavItem[];
  active: string | undefined;
  menuBadge: boolean;
  onMenu: () => void;
}) {
  const { t } = useTranslation('ui');
  // a section that has no tab of its own lights up «Menu», where it lives
  const inMenu = !!active && !tabs.some((tab) => tab.path === active);

  return (
    <nav className={styles.bottomNav} aria-label={t('actions.menu')}>
      {tabs.map((tab) => (
        <Link
          key={tab.path}
          to={tab.path}
          className={styles.bottomTab}
          aria-current={tab.path === active ? 'page' : undefined}
          style={tab.hue && hueStyle(tab.hue)}
        >
          <Badge dot={!!tab.badge} title={tab.badgeTitle} offset={DOT_OFFSET}>
            <span className={styles.bottomIcon}>{tab.icon}</span>
          </Badge>
          <span className={styles.bottomLabel}>{tab.label}</span>
        </Link>
      ))}
      <button
        type="button"
        className={styles.bottomTab}
        data-current={inMenu || undefined}
        aria-label={t('actions.openMenu')}
        onClick={onMenu}
      >
        <Badge dot={menuBadge} offset={DOT_OFFSET}>
          <span className={styles.bottomIcon}>
            <MenuOutlined />
          </span>
        </Badge>
        <span className={styles.bottomLabel}>{t('actions.menu')}</span>
      </button>
    </nav>
  );
}

interface Props {
  brand: ReactNode;
  nav: NavGroup[];
  /** Up to four sections for the phone's bottom bar; without them a phone keeps the menu button in the header. */
  phoneTabs?: NavItem[];
  /** Language and theme for a phone, where the header has no room: shown in the menu drawer. */
  phoneTools?: ReactNode;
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
export function AppShell({
  brand,
  nav,
  phoneTabs,
  phoneTools,
  headerStart,
  headerEnd,
  siderFooter,
  banner,
  children,
}: Props) {
  const { t } = useTranslation('ui');
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const compact = !screens.xl;
  const [narrow, toggleNarrow] = useCollapsed();
  const phone = useMediaQuery(PHONE_QUERY);
  const { pathname } = useLocation();
  const bottomNav = phone && !!phoneTabs?.length;
  const tabPaths = new Set(phoneTabs?.map((tab) => tab.path));
  const active = activePath(nav, pathname);
  const mark = useMemo(() => {
    const item = nav.flatMap((g) => g.items).find((i) => i.path === active);
    return item?.hue ? { icon: item.icon, hue: item.hue } : null;
  }, [nav, active]);

  const toggleText = t(narrow ? 'actions.expandMenu' : 'actions.collapseMenu');

  const sider = (collapsed: boolean, onNavigate?: () => void) => (
    <div className={collapsed ? `${styles.siderInner} ${styles.collapsed}` : styles.siderInner}>
      <div className={styles.siderBrand}>{brand}</div>
      <nav className={styles.nav}>
        <SideNav groups={nav} collapsed={collapsed} onNavigate={onNavigate} />
      </nav>
      {phone && phoneTools && <div className={styles.phoneTools}>{phoneTools}</div>}
      {siderFooter &&
        (collapsed ? (
          <div className={styles.siderFooterIcon}>
            <Popover content={siderFooter} placement="rightBottom" trigger={['hover', 'click']}>
              <Button type="text" icon={<CustomerServiceOutlined />} aria-label={t('actions.contacts')} />
            </Popover>
          </div>
        ) : (
          <div className={styles.siderFooter}>{siderFooter}</div>
        ))}
    </div>
  );

  return (
    <Layout className={bottomNav ? `${styles.root} ${styles.withBottomNav}` : styles.root}>
      {!compact && (
        <Layout.Sider
          width={SIDER_WIDTH}
          collapsedWidth={SIDER_COLLAPSED_WIDTH}
          collapsed={narrow}
          className={styles.sider}
        >
          {sider(narrow)}
        </Layout.Sider>
      )}

      <Drawer
        open={compact && drawerOpen}
        placement="left"
        size={phone ? 'min(86vw, 340px)' : SIDER_WIDTH + 16}
        closable={false}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        {sider(false, () => setDrawerOpen(false))}
      </Drawer>

      <Layout>
        <Layout.Header className={styles.header}>
          {!compact && (
            <Tooltip title={toggleText} placement="bottomLeft">
              <Button
                type="text"
                className={styles.toggle}
                icon={narrow ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                aria-label={toggleText}
                aria-expanded={!narrow}
                onClick={toggleNarrow}
              />
            </Tooltip>
          )}
          {compact && !bottomNav && (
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
          <SectionMark value={mark}>{children}</SectionMark>
        </Layout.Content>
      </Layout>

      {bottomNav && (
        <BottomNav
          tabs={phoneTabs}
          active={active}
          menuBadge={nav.some((g) => g.items.some((i) => !!i.badge && !tabPaths.has(i.path)))}
          onMenu={() => setDrawerOpen(true)}
        />
      )}
    </Layout>
  );
}
