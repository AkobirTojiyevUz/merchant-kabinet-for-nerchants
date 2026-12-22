import { AlertOutlined, AppstoreOutlined, MobileOutlined } from '@ant-design/icons';
import { Caption, StatCard, StatGrid } from '@uzcard/ui';
import { Flex } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import { PRODUCTS } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { Overview } from '../types';

const TERMINAL_HINTS = [
  { key: 'error', tone: 'error' },
  { key: 'rejected', tone: 'danger' },
  { key: 'suspended', tone: 'suspended' },
] as const;

/** The clickable summary cards at the top of «Главная»: terminals, what needs action, products. */
export function OverviewCards({ overview }: { overview: Overview }) {
  const { t } = useTranslation(['home', 'common']);
  const navigate = useNavigate();
  const { access } = useSession();
  const { terminals, attention } = overview;
  const issues = attention.reduce((sum, item) => sum + item.count, 0);
  const blocked = attention.some((item) => item.kind === 'blocked');
  const terminalHints = TERMINAL_HINTS.filter((h) => terminals[h.key]);

  return (
    <StatGrid min={260}>
      <StatCard
        icon={<MobileOutlined />}
        label={t('kpi.terminals')}
        value={
          terminals.active === null
            ? terminals.total
            : t('kpi.terminalsValue', { active: terminals.active, total: terminals.total })
        }
        hint={terminals.active === null ? t('kpi.statesUnknown') : undefined}
        onClick={() => void navigate(cabinetPath('terminals'))}
      >
        {terminalHints.length > 0 &&
          terminalHints.map((h) => (
            <span key={h.key} style={{ color: `var(--tone-${h.tone}-fg)`, fontWeight: 600 }}>
              {t(`kpi.hint.${h.key}`, { count: terminals[h.key] })}
            </span>
          ))}
      </StatCard>

      <StatCard
        icon={<AlertOutlined />}
        label={t('kpi.attention')}
        value={issues}
        tone={blocked ? 'danger' : 'default'}
        hint={attention.length ? undefined : t('kpi.allGood')}
        onClick={() => void navigate(cabinetPath('notifications'))}
      >
        {attention.length > 0 &&
          attention
            .slice(0, 3)
            .map((item) => (
              <Caption key={item.kind}>{t(`kpi.issue.${item.kind}`, { count: item.count })}</Caption>
            ))}
      </StatCard>

      {access.isOwner && (
        <StatCard
          icon={<AppstoreOutlined />}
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
