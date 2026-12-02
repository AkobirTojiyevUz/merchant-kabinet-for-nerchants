import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Descriptions, Empty, Flex, Radio, Row, Skeleton, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate, initials, PageHeader, useAction, type LanguageCode as Language } from '@uzcard/ui';
import { moderationApi, moderationKeys, moderationQueries, type ModerationItem } from './api';
import { REJECT_REASONS, type RejectReason } from './types';
import styles from './ModerationPage.module.css';

/** "35 мин", "5 ч", "2 дн" — how long a card has been waiting. */
function useWaitingTime() {
  const { t } = useTranslation('moderation');
  return (since: string) => {
    const minutes = Math.max(1, dayjs().diff(dayjs(since), 'minute'));
    if (minutes < 60) return t('waiting.minutes', { count: minutes });
    if (minutes < 24 * 60) return t('waiting.hours', { count: Math.floor(minutes / 60) });
    return t('waiting.days', { count: Math.floor(minutes / (24 * 60)) });
  };
}

function ReviewCard({ item }: { item: ModerationItem }) {
  const { t, i18n } = useTranslation('moderation');
  const [reason, setReason] = useState<RejectReason>();
  const invalidate = [moderationKeys.all, ['navigation']] as const;
  const approve = useAction(moderationApi.approve, { invalidate, success: t('approved') });
  const reject = useAction(moderationApi.reject, { invalidate, success: t('rejected') });
  const busy = approve.isPending || reject.isPending;

  return (
    <Card>
      <Flex gap={16} align="center">
        <span className={styles.logo} aria-hidden>
          {initials(item.tradeName)}
        </span>
        <Flex vertical>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {item.tradeName}
          </Typography.Title>
          <Typography.Text type="secondary">
            <Link to={`/merchants/${item.merchantId}`}>{item.legalName}</Link>
            {` · ${item.category[i18n.resolvedLanguage as Language] ?? item.category.ru}`}
          </Typography.Text>
        </Flex>
      </Flex>

      <Descriptions
        column={1}
        size="small"
        style={{ marginTop: 20 }}
        items={[
          {
            key: 'logo',
            label: t('logo'),
            children: t('logoMeta', { format: item.logo.format, size: item.logo.sizeKb }),
          },
          {
            key: 'site',
            label: t('website'),
            children: item.website ? (
              <a href={`https://${item.website}`} target="_blank" rel="noreferrer noopener">
                {item.website}
              </a>
            ) : (
              '—'
            ),
          },
          { key: 'submitted', label: t('submitted'), children: formatDate(item.submittedAt, 'dateTime') },
        ]}
      />

      <Typography.Text strong style={{ display: 'block', margin: '16px 0 8px' }}>
        {t('rejectReason')}
      </Typography.Text>
      <Radio.Group
        optionType="button"
        value={reason}
        onChange={(e) => setReason(e.target.value as RejectReason)}
        options={REJECT_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))}
      />

      <Flex gap={8} style={{ marginTop: 20 }}>
        <Button
          type="primary"
          loading={approve.isPending}
          disabled={busy}
          onClick={() => approve.mutate(item.id)}
        >
          {t('approve')}
        </Button>
        <Button
          danger
          loading={reject.isPending}
          disabled={busy || !reason}
          onClick={() => reason && reject.mutate({ id: item.id, reason })}
        >
          {t('reject')}
        </Button>
      </Flex>
    </Card>
  );
}

function QueueCard({
  items,
  selectedId,
  onSelect,
}: {
  items: ModerationItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation('moderation');
  const waiting = useWaitingTime();

  return (
    <Card title={t('queue', { count: items.length })} styles={{ body: { padding: 8 } }}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={item.id === selectedId ? `${styles.queueItem} ${styles.active}` : styles.queueItem}
          onClick={() => onSelect(item.id)}
        >
          <span>{item.tradeName}</span>
          <span className="muted">{waiting(item.submittedAt)}</span>
        </button>
      ))}
    </Card>
  );
}

export function ModerationPage() {
  const { t } = useTranslation('moderation');
  const { data: queue, isPending } = useQuery(moderationQueries.queue());
  const [selectedId, setSelectedId] = useState<string>();
  const current = queue?.find((c) => c.id === selectedId) ?? queue?.[0];

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      {isPending ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : current && queue ? (
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} xl={16}>
            <ReviewCard key={current.id} item={current} />
          </Col>
          <Col xs={24} xl={8}>
            <QueueCard items={queue} selectedId={current.id} onSelect={setSelectedId} />
          </Col>
        </Row>
      ) : (
        <Card>
          <Empty description={t('empty')} />
        </Card>
      )}
    </div>
  );
}
