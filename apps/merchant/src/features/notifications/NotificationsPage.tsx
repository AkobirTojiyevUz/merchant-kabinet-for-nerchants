import { useQuery } from '@tanstack/react-query';
import { BellOutlined } from '@ant-design/icons';
import {
  Caption,
  EmptyState,
  formatDate,
  PageHeader,
  Panel,
  QueryState,
  useAction,
  ViewTabs,
} from '@uzcard/ui';
import { Button, Flex, Typography } from 'antd';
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
import { notificationPath } from './links';
import styles from './Notifications.module.css';
import { useActionableCount } from './useActionableCount';
import { notificationTone, useNotificationText } from './useNotificationText';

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
  const tone = notificationTone(n.type);

  return (
    <div
      className={`${styles.row} ${n.read ? '' : styles.unread}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(n, false)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(n, false)}
    >
      <span className={styles.dot} style={{ background: `var(--tone-${tone}-fg)` }} aria-hidden />
      <Flex vertical gap={2} className={styles.content}>
        <Typography.Text strong={!n.read}>{text.title}</Typography.Text>
        <span className={styles.body}>{text.body}</span>

        <Caption>{formatDate(n.createdAt, 'dateTime')}</Caption>
      </Flex>
      {canAct && n.actionable && n.link && text.cta && (
        <Button
          size="small"
          className={styles.action}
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
  const { access, merchant } = useSession();
  const actionable = useActionableCount();
  // the menu badge counts what needs an action: the page opens on that list
  const [filter, setFilter] = useState<NotificationFilter>(() =>
    (actionable ?? merchant?.counters.notifications) ? 'actionable' : 'all',
  );
  const query = useQuery(notificationQueries.list(merchantId, filter));

  const after = { invalidate: [notificationKeys.all(merchantId)] };
  const markRead = useAction((id: string) => notificationsApi.markRead(merchantId, id), after);
  const markAll = useAction(() => notificationsApi.markAllRead(merchantId), {
    ...after,
    success: t('allRead'),
  });

  const open = (n: MerchantNotification, follow: boolean) => {
    if (!n.read) markRead.mutate(n.id);
    const path = notificationPath(n);
    if (follow && path) void navigate(path);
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

      <Panel flush>
        <ViewTabs<NotificationFilter>
          tabs={NOTIFICATION_FILTERS.map((f) => ({
            key: f,
            label: t(`filters.${f}`),
            count: f === 'all' ? undefined : f === 'actionable' ? actionable : counts?.unread,
          }))}
          value={filter}
          onChange={setFilter}
        />
        <div className={styles.list}>
          <QueryState query={query}>
            {(data) =>
              data.items.length ? (
                data.items.map((n) => (
                  <NotificationRow key={n.id} n={n} onOpen={open} canAct={access.isOwner} />
                ))
              ) : (
                <EmptyState title={t('empty')} icon={<BellOutlined />} />
              )
            }
          </QueryState>
        </div>
      </Panel>
    </div>
  );
}
