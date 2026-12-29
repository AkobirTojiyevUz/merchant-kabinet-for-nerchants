import { ApiOutlined, DesktopOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Caption, ConfirmButton, formatDate, joinMeta, Pill, QueryState, useAction } from '@uzcard/ui';
import { Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { accountApi, sessionsQuery, UNKNOWN_DEVICE } from './api';

export function SessionsCard() {
  const { t } = useTranslation('account');
  const query = useQuery(sessionsQuery);
  const endOthers = useAction(accountApi.endOtherSessions, {
    invalidate: [sessionsQuery.queryKey],
    success: t('sessions.ended'),
  });
  const hasOthers = query.data?.sessions.some((s) => !s.current);

  return (
    <Card
      title={t('sessions.title')}
      extra={
        hasOthers && (
          <ConfirmButton
            danger
            confirm={t('sessions.endOthersConfirm')}
            loading={endOthers.isPending}
            onConfirm={() => endOthers.mutate()}
          >
            {t('sessions.endOthers')}
          </ConfirmButton>
        )
      }
    >
      <QueryState query={query} skeletonRows={3}>
        {({ sessions }) => (
          <Flex vertical gap={12}>
            {sessions.map((s) => {
              const automated = s.device === UNKNOWN_DEVICE;
              const DeviceIcon = automated ? ApiOutlined : DesktopOutlined;
              return (
                <Flex key={s.id} align="center" gap={12}>
                  <DeviceIcon style={{ fontSize: 18, color: 'var(--color-text-muted)' }} />
                  <Flex vertical style={{ flex: 1 }}>
                    <Typography.Text strong>{automated ? t('sessions.automated') : s.device}</Typography.Text>
                    <Caption>{joinMeta(s.ip, formatDate(s.lastSeenAt, 'dateTime'))}</Caption>
                  </Flex>
                  {s.current && <Pill tone="info">{t('sessions.current')}</Pill>}
                </Flex>
              );
            })}
            {!hasOthers && <Typography.Text type="secondary">{t('sessions.onlyThis')}</Typography.Text>}
          </Flex>
        )}
      </QueryState>
    </Card>
  );
}
