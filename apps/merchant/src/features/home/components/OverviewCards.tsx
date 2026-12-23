import { AlertOutlined, AppstoreOutlined, MobileOutlined } from '@ant-design/icons';
import { StatCard, StatGrid } from '@uzcard/ui';
import { Flex } from 'antd';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { cabinetPath, canOpen } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import { PRODUCTS } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import styles from '../Home.module.css';
import { ATTENTION_ORDER, attentionPath } from '../links';
import type { Overview } from '../types';

const TERMINAL_HINTS = [
  { key: 'error', tone: 'error' },
  { key: 'rejected', tone: 'danger' },
  { key: 'suspended', tone: 'suspended' },
] as const;

/** A line of a card with its own destination; plain text when the user may not open it. */
function CardLine({ to, style, children }: { to?: string; style?: CSSProperties; children: ReactNode }) {
  if (!to) return <span style={style}>{children}</span>;
  return (
    <Link to={to} className={styles.cardLine} style={style}>
      {children}
    </Link>
  );
}

/** The clickable summary cards at the top of «Главная»: terminals, what needs action, products. */
export function OverviewCards({ overview }: { overview: Overview }) {
  const { t } = useTranslation(['home', 'common']);
  const navigate = useNavigate();
  const { access } = useSession();
  const { terminals } = overview;
  const attention = ATTENTION_ORDER.flatMap((kind) => overview.attention.filter((i) => i.kind === kind));
  const seesTerminals = canOpen('terminals', access);
  /** The card opens its most urgent issue; every other one is a link of its own. */
  const urgent = attention.map((i) => attentionPath(i.kind, access)).find(Boolean);
  const issues = attention.reduce((sum, item) => sum + item.count, 0);
  const blocked = attention.some((item) => item.kind === 'blocked');
  const terminalHints = TERMINAL_HINTS.filter((h) => terminals[h.key]);

  return (
    <StatGrid min={260}>
      <StatCard
        icon={<MobileOutlined />}
        hue="teal"
        label={t('kpi.terminals')}
        value={
          terminals.active === null
            ? terminals.total
            : t('kpi.terminalsValue', { active: terminals.active, total: terminals.total })
        }
        hint={terminals.active === null ? t('kpi.statesUnknown') : undefined}
        onClick={seesTerminals ? () => void navigate(cabinetPath('terminals')) : undefined}
      >
        {terminalHints.length > 0 &&
          terminalHints.map((h) => (
            <CardLine
              key={h.key}
              to={seesTerminals ? cabinetPath('terminals', { status: h.key }) : undefined}
              style={{ color: `var(--tone-${h.tone}-fg)`, fontWeight: 600 }}
            >
              {t(`kpi.hint.${h.key}`, { count: terminals[h.key] })}
            </CardLine>
          ))}
      </StatCard>

      <StatCard
        icon={<AlertOutlined />}
        label={t('kpi.attention')}
        value={issues}
        tone={blocked ? 'danger' : issues > 0 ? 'warning' : 'success'}
        hint={attention.length ? undefined : t('kpi.allGood')}
        onClick={() => void navigate(urgent ?? cabinetPath('notifications'))}
      >
        {attention.length > 0 &&
          attention.map((item) => (
            <CardLine key={item.kind} to={attentionPath(item.kind, access)}>
              {t(`kpi.issue.${item.kind}`, { count: item.count })}
            </CardLine>
          ))}
      </StatCard>

      {access.isOwner && (
        <StatCard
          icon={<AppstoreOutlined />}
          hue="violet"
          label={t('kpi.products')}
          onClick={() => void navigate(cabinetPath('products'))}
        >
          {/* Unknown states (integration-hub down): every product «unknown»; otherwise only those reported. */}
          {PRODUCTS.filter((p) => !overview.products || overview.products[p]).map((p) => (
            <Flex key={p} justify="space-between" align="center" gap={8}>
              <span>{t(`common:product.${p}`)}</span>
              <StatusBadge group="productAggregate" value={overview.products?.[p] ?? 'unknown'} />
            </Flex>
          ))}
        </StatCard>
      )}
    </StatGrid>
  );
}
