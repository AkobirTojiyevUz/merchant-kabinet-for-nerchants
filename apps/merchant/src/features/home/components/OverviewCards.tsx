import { Card, Col, Flex, Row, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath, type SectionKey } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import { PRODUCTS } from '@/shared/types/domain';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { Overview } from '../types';
import styles from '../Home.module.css';

const TERMINAL_HINTS = [
  { key: 'error', tone: 'error' },
  { key: 'rejected', tone: 'danger' },
  { key: 'suspended', tone: 'suspended' },
] as const;

/** The three clickable summary cards at the top of «Главная». */
export function OverviewCards({ overview }: { overview: Overview }) {
  const { t } = useTranslation(['home', 'common']);
  const navigate = useNavigate();
  const { access } = useSession();
  const { terminals, attention } = overview;
  const issues = attention.reduce((sum, item) => sum + item.count, 0);
  const blocked = attention.some((item) => item.kind === 'blocked');

  const cards: { key: string; title: string; to: SectionKey; body: ReactNode; hidden?: boolean }[] = [
    {
      key: 'terminals',
      title: t('kpi.terminals'),
      to: 'terminals',
      body: (
        <>
          <div className={styles.kpiValue}>
            {terminals.active === null
              ? terminals.total
              : t('kpi.terminalsValue', { active: terminals.active, total: terminals.total })}
          </div>
          {terminals.active === null && (
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {t('kpi.statesUnknown')}
            </Typography.Text>
          )}
          {TERMINAL_HINTS.filter((h) => terminals[h.key]).map((h) => (
            <Typography.Text key={h.key} style={{ color: `var(--tone-${h.tone}-fg)`, fontSize: 13 }}>
              {t(`kpi.hint.${h.key}`, { count: terminals[h.key] })}
            </Typography.Text>
          ))}
        </>
      ),
    },
    {
      key: 'attention',
      title: t('kpi.attention'),
      to: 'notifications',
      body: (
        <>
          <div
            className={styles.kpiValue}
            style={blocked ? { color: 'var(--color-danger-text)' } : undefined}
          >
            {issues}
          </div>
          {attention.length ? (
            attention.slice(0, 3).map((item) => (
              <Typography.Text key={item.kind} type="secondary" style={{ fontSize: 13 }}>
                {t(`kpi.issue.${item.kind}`, { count: item.count })}
              </Typography.Text>
            ))
          ) : (
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {t('kpi.allGood')}
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      key: 'products',
      title: t('kpi.products'),
      to: 'products',
      hidden: !access.isOwner,
      // Unknown states (integration-hub down): every product «unknown»; otherwise only those reported.
      body: PRODUCTS.filter((p) => !overview.products || overview.products[p]).map((p) => (
        <Flex key={p} justify="space-between" align="center" gap={8}>
          <span>{t(`common:product.${p}`)}</span>
          <StatusBadge group="productAggregate" value={overview.products?.[p] ?? 'unknown'} />
        </Flex>
      )),
    },
  ];

  const visible = cards.filter((c) => !c.hidden);

  return (
    <Row gutter={[16, 16]}>
      {visible.map((card) => (
        <Col key={card.key} xs={24} md={24 / visible.length}>
          <Card
            className={styles.clickable}
            role="link"
            tabIndex={0}
            onClick={() => void navigate(cabinetPath(card.to))}
            onKeyDown={(e) => e.key === 'Enter' && void navigate(cabinetPath(card.to))}
          >
            <Flex vertical gap={6}>
              <Typography.Text type="secondary">{card.title}</Typography.Text>
              {card.body}
            </Flex>
          </Card>
        </Col>
      ))}
    </Row>
  );
}
