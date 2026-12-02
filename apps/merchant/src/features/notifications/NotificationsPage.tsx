import { useQuery } from '@tanstack/react-query';
import { formatDate, PageHeader, QueryState, useAction } from '@uzcard/ui';
import { Button, Card, Empty, Flex, Segmented, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { MerchantNotification } from '@/shared/types/entities';
import {
  NOTIFICATION_FILTERS,
  notificationKeys,
  notificationQueries,
  notificationsApi,
  type NotificationFilter,
} from './api';
import styles from './Notifications.module.css';
import { NOTIFICATION_TONE, useNotificationText } from './useNotificationText';

function NotificationRow({
  n,
  onOpen,
  canAct,
}: {
  n: MerchantNotification;
  onOpen: (n: MerchantNotification, follow: boolean) => void;
  canAct: boolean;
}) {
  const text = useNotificationText()(n);
  const tone = NOTIFICATION_TONE[n.type];

  return (
    <div
      className={`${styles.row} ${n.read ? '' : styles.unread}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(n, false)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(n, false)}
    >
      <span className={styles.dot} style={{ background: `var(--tone-${tone}-fg)` }} aria-hidden />
      <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
        <Typography.Text strong={!n.read}>{text.title}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {text.body}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatDate(n.createdAt, 'dateTime')}
        </Typography.Text>
      </Flex>
      {canAct && n.actionable && n.link && text.cta && (
        <Button
          size="small"
          type="primary"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(n, true);
          }}
        >
          {text.cta}
        </Button>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const { t } = useTranslation('notifications');
  const navigate = useNavigate();
  const merchantId = useMerchantId();
  const { access, refreshContext } = useSession();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const query = useQuery(notificationQueries.list(merchantId, filter));

  const after = { invalidate: [notificationKeys.all(merchantId)] };
  const markRead = useAction(
    (id: string) => notificationsApi.markRead(merchantId, id).then(refreshContext),
    after,
  );
  const markAll = useAction(() => notificationsApi.markAllRead(merchantId).then(refreshContext), {
    ...after,
    success: t('allRead'),
  });

  const open = (n: MerchantNotification, follow: boolean) => {
    if (!n.read) markRead.mutate(n.id);
    if (follow && n.link) void navigate(n.link);
  };

  const counts = query.data?.counts;

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        extra={
          !!counts?.unread && (
            <Button onClick={() => markAll.mutate(undefined)} loading={markAll.isPending}>
              {t('markAll')}
            </Button>
          )
        }
      />

      <Segmented<NotificationFilter>
        value={filter}
        onChange={setFilter}
        options={NOTIFICATION_FILTERS.map((f) => ({
          value: f,
          label: f === 'all' || !counts ? t(`filters.${f}`) : `${t(`filters.${f}`)} · ${counts[f]}`,
        }))}
        style={{ alignSelf: 'flex-start' }}
      />

      <QueryState query={query}>
        {(data) => (
          <Card styles={{ body: { padding: 0 } }}>
            {data.items.length ? (
              data.items.map((n) => (
                <NotificationRow key={n.id} n={n} onOpen={open} canAct={access.isOwner} />
              ))
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('empty')} style={{ padding: 32 }} />
            )}
          </Card>
        )}
      </QueryState>
    </div>
  );
}
