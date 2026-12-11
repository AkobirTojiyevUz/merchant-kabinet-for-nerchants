import { PictureOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Descriptions, Empty, Flex, Radio, Row, Skeleton, Tabs, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDate, initials, PageHeader, useAction, useLocalizedName, useUrlFilters } from '@uzcard/ui';
import { Pill } from '@/shared/ui/StatusBadge';
import { moderationApi, moderationKeys, moderationQueries, type ModerationItem } from './api';
import {
  PHOTO_REJECT_REASONS,
  REJECT_REASONS,
  type BranchPhotoReview,
  type CardSource,
  type RejectReason,
} from './types';
import styles from './ModerationPage.module.css';

const INVALIDATE = [moderationKeys.all, ['navigation']] as const;

/** "35 мин", "5 ч", "2 дн" — how long an item has been waiting. */
function useWaitingTime() {
  const { t } = useTranslation('moderation');
  return (since: string) => {
    const minutes = Math.max(1, dayjs().diff(dayjs(since), 'minute'));
    if (minutes < 60) return t('waiting.minutes', { count: minutes });
    if (minutes < 24 * 60) return t('waiting.hours', { count: Math.floor(minutes / 60) });
    return t('waiting.days', { count: Math.floor(minutes / (24 * 60)) });
  };
}

function useSourceLabel() {
  const { t } = useTranslation('moderation');
  return (source: CardSource) =>
    source.kind === 'agent_draft'
      ? t('source.agent_draft', { name: source.agentName })
      : t(`source.${source.kind}`, { date: formatDate(source.at) });
}

function ReviewCard({ item }: { item: ModerationItem }) {
  const { t } = useTranslation('moderation');
  const localized = useLocalizedName();
  const sourceLabel = useSourceLabel();
  const [reason, setReason] = useState<RejectReason>();
  const approve = useAction(moderationApi.approve, { invalidate: INVALIDATE, success: t('approved') });
  const reject = useAction(moderationApi.reject, { invalidate: INVALIDATE, success: t('rejected') });
  const busy = approve.isPending || reject.isPending;

  return (
    <Card>
      <Flex gap={16} align="center">
        <span className={styles.logo} aria-hidden>
          {initials(item.tradeName)}
        </span>
        <Flex vertical style={{ minWidth: 0 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {item.tradeName}
          </Typography.Title>
          <Link to={`/merchants/${item.merchantId}`}>{item.legalName}</Link>
        </Flex>
      </Flex>

      <Descriptions
        column={1}
        size="small"
        style={{ marginTop: 20 }}
        items={[
          {
            key: 'category',
            label: t('category'),
            children: item.categoryName ? localized(item.categoryName.group) : '—',
          },
          {
            key: 'subcategory',
            label: t('subcategory'),
            children: item.categoryName ? localized(item.categoryName.subcategory) : '—',
          },
          {
            key: 'logo',
            label: t('logo'),
            children: t('logoMeta', { format: item.logo.format, size: item.logo.sizeKb }),
          },
          { key: 'source', label: t('sourceLabel'), children: sourceLabel(item.source) },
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

function CardsTab() {
  const { t } = useTranslation('moderation');
  const { data: queue, isPending } = useQuery(moderationQueries.queue());
  const [selectedId, setSelectedId] = useState<string>();
  const current = queue?.find((c) => c.id === selectedId) ?? queue?.[0];

  if (isPending) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (!current || !queue)
    return (
      <Card>
        <Empty description={t('empty')} />
      </Card>
    );
  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={16}>
        <ReviewCard key={current.id} item={current} />
      </Col>
      <Col xs={24} xl={8}>
        <QueueCard items={queue} selectedId={current.id} onSelect={setSelectedId} />
      </Col>
    </Row>
  );
}

function PhotoReviewCard({ review }: { review: BranchPhotoReview }) {
  const { t } = useTranslation('moderation');
  const waiting = useWaitingTime();
  const approve = useAction(moderationApi.approvePhotos, {
    invalidate: INVALIDATE,
    success: t('photos.approved'),
  });
  const reject = useAction(moderationApi.rejectPhotos, {
    invalidate: INVALIDATE,
    success: t('rejected'),
  });
  const busy = approve.isPending || reject.isPending;
  const uploader =
    review.uploadedBy.kind === 'agent'
      ? t('photos.byAgent', { name: review.uploadedBy.name })
      : review.uploadedBy.name;

  return (
    <Card>
      <Flex justify="space-between" align="start" gap={12} wrap>
        <Flex vertical style={{ minWidth: 0 }}>
          <Typography.Text strong style={{ fontSize: 15 }}>
            {review.branchName}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            <Link to={`/merchants/${review.merchantId}`}>{review.merchantName}</Link>
            {` · ${review.address} · ${t('photos.uploaded', { name: uploader })}`}
          </Typography.Text>
        </Flex>
        <Flex gap={8} align="center">
          <span className="muted" style={{ fontSize: 12 }}>
            {waiting(review.submittedAt)}
          </span>
          <Pill tone="info" plain>
            {t('photos.count', { count: review.photos })}
          </Pill>
        </Flex>
      </Flex>

      <div className={styles.photos}>
        {Array.from({ length: review.photos }, (_, i) => (
          <figure key={i} className={styles.photo}>
            <PictureOutlined aria-hidden />
            <figcaption>{i ? t('photos.photo', { n: i + 1 }) : t('photos.cover')}</figcaption>
          </figure>
        ))}
      </div>

      <Flex gap={8} wrap>
        <Button
          type="primary"
          loading={approve.isPending}
          disabled={busy}
          onClick={() => approve.mutate(review.id)}
        >
          {t('photos.approveAll')}
        </Button>
        {PHOTO_REJECT_REASONS.map((reason) => (
          <Button
            key={reason}
            danger
            disabled={busy}
            loading={reject.isPending && reject.variables.reason === reason}
            onClick={() => reject.mutate({ id: review.id, reason })}
          >
            {t(`photos.reject.${reason}`)}
          </Button>
        ))}
      </Flex>
    </Card>
  );
}

function PhotosTab() {
  const { t } = useTranslation('moderation');
  const { data, isPending } = useQuery(moderationQueries.photos());

  if (isPending) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (!data?.length)
    return (
      <Card>
        <Empty description={t('photos.empty')} />
      </Card>
    );
  return (
    <Flex vertical gap={16}>
      {data.map((review) => (
        <PhotoReviewCard key={review.id} review={review} />
      ))}
    </Flex>
  );
}

export function ModerationPage() {
  const { t } = useTranslation('moderation');
  const [filters, setFilters] = useUrlFilters({ tab: 'cards' });
  const cards = useQuery(moderationQueries.queue());
  const photos = useQuery(moderationQueries.photos());

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      <Tabs
        activeKey={filters.tab}
        onChange={(tab) => setFilters({ tab })}
        items={[
          {
            key: 'cards',
            label: t('tabs.cards', { count: cards.data?.length ?? 0 }),
            children: <CardsTab />,
          },
          {
            key: 'photos',
            label: t('tabs.photos', { count: photos.data?.length ?? 0 }),
            children: <PhotosTab />,
          },
        ]}
      />
    </div>
  );
}
