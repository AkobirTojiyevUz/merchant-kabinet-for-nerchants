import { CheckOutlined } from '@ant-design/icons';
import { Caption, formatDate, Pill } from '@uzcard/ui';
import { Button, Card, Flex, Progress, Typography } from 'antd';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath, type SectionKey } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';
import type { ChecklistItem, ChecklistStep } from '../types';
import styles from '../Home.module.css';

type T = TFunction<'home'>;

const LOGO_STATES = ['none', 'review', 'ok', 'rejected'] as const;

interface StepConfig {
  cta?: {
    section: SectionKey;
    label: (t: T) => string;
    /** Opens the list on what is left to do. */
    filter?: (params: ChecklistItem['params']) => Record<string, string> | undefined;
  };
  sub: (t: T, item: ChecklistItem) => string;
}

const STEPS: Record<ChecklistStep, StepConfig> = {
  // the date is when it was signed: an unsigned step may still carry the previous signature's date
  offers: {
    cta: { section: 'offers', label: (t) => t('checklist.open') },
    sub: (t, { done, params }) =>
      done && params.date ? formatDate(params.date) : t('checklist.offers.pending'),
  },
  terminals: {
    cta: {
      section: 'terminals',
      label: (t) => t('checklist.open'),
      filter: ({ error }) => (Number(error) ? { status: 'error' } : undefined),
    },
    sub: (t, { params }) =>
      [
        t('checklist.terminals.sub', { active: params.active, total: params.total }),
        Number(params.error) && t('checklist.terminals.error', { count: Number(params.error) }),
      ]
        .filter(Boolean)
        .join(' · '),
  },
  branches: {
    cta: {
      section: 'branches',
      label: (t) => t('checklist.check'),
      filter: ({ visible, total }) =>
        Number(visible) < Number(total) ? { filter: 'unpublished' } : undefined,
    },
    sub: (t, { params }) => t('checklist.branches.sub', { visible: params.visible, total: params.total }),
  },
  firstSale: {
    sub: (t, { done, params }) =>
      done && params.date ? formatDate(params.date) : t('checklist.firstSale.pending'),
  },
  logo: {
    cta: { section: 'profile', label: (t) => t('checklist.add') },
    sub: (t, { params }) => t(`checklist.logo.${LOGO_STATES.find((s) => s === params.status) ?? 'none'}`),
  },
  cashiers: {
    cta: { section: 'staff', label: (t) => t('checklist.invite') },
    sub: (t) => t('checklist.cashiers.sub'),
  },
  materials: { cta: { section: 'merchandising', label: (t) => t('checklist.download') }, sub: () => 'PDF' },
};

/** «Запуск»: what is left before the merchant sells in installments. CTAs only for the owner. */
export function LaunchChecklist({ items }: { items: ChecklistItem[] }) {
  const { t } = useTranslation('home');
  const navigate = useNavigate();
  const { access } = useSession();
  const done = items.filter((i) => i.done).length;

  return (
    <Card
      title={t('checklist.title')}
      extra={
        <Pill tone="info" plain>
          {t('checklist.progress', { done, total: items.length })}
        </Pill>
      }
    >
      <Progress
        percent={items.length ? Math.round((done / items.length) * 100) : 0}
        showInfo={false}
        size="small"
        strokeColor="var(--brand-primary)"
        railColor="var(--color-surface-pressed)"
        aria-label={t('checklist.progress', { done, total: items.length })}
        style={{ marginBottom: 16 }}
      />
      <div className={styles.steps}>
        {items.map((item, index) => {
          const step = STEPS[item.step];
          return (
            <Flex key={item.step} align="center" gap={12}>
              <span className={`${styles.step} ${item.done ? styles.stepDone : ''}`}>
                {item.done ? <CheckOutlined /> : index + 1}
              </span>
              <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                <Typography.Text strong={!item.done}>{t(`checklist.${item.step}.title`)}</Typography.Text>
                <Caption>{step.sub(t, item)}</Caption>
              </Flex>
              {step.cta && !item.done && access.isOwner && (
                <Button
                  size="small"
                  onClick={() =>
                    void navigate(cabinetPath(step.cta!.section, step.cta!.filter?.(item.params)))
                  }
                >
                  {step.cta.label(t)}
                </Button>
              )}
            </Flex>
          );
        })}
      </div>
    </Card>
  );
}
