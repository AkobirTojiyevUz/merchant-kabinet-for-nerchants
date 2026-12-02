import { CloudServerOutlined } from '@ant-design/icons';
import { Button, Card, Result } from 'antd';
import { useTranslation } from 'react-i18next';

/** Operations come from a separate service; its outage must not break the rest of the cabinet. */
export function OpsUnavailable({
  onRetry,
  retrying,
  compact,
}: {
  onRetry: () => void;
  retrying?: boolean;
  compact?: boolean;
}) {
  const { t } = useTranslation(['operations', 'ui']);
  return (
    <Card>
      <Result
        status={compact ? undefined : 'warning'}
        icon={compact ? <CloudServerOutlined style={{ color: 'var(--color-warning)' }} /> : undefined}
        title={t('unavailable.title')}
        subTitle={t('unavailable.body')}
        extra={
          <Button onClick={onRetry} loading={retrying}>
            {t('ui:actions.retry')}
          </Button>
        }
      />
    </Card>
  );
}
