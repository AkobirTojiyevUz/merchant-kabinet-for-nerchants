import { useQuery } from '@tanstack/react-query';
import { formatDate } from '@uzcard/ui';
import { Button, Card, Timeline, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import type { SystemRole } from '@/shared/types/domain';
import { staffQueries } from '../api';
import { useRoleName } from '../useRoleName';

const COLLAPSED = 3;
const SYSTEM_ROLES: readonly SystemRole[] = ['owner', 'manager', 'accountant', 'cashier'];

/** Log entries carry a system role code or the custom role's own name. */
const systemRole = (value: string | undefined) => SYSTEM_ROLES.find((r) => r === value) ?? null;

export function StaffLog() {
  const { t } = useTranslation('staff');
  const roleName = useRoleName();
  const merchantId = useMerchantId();
  const log = useQuery(staffQueries.log(merchantId));
  const [expanded, setExpanded] = useState(false);
  const entries = log.data ?? [];
  const shown = expanded ? entries : entries.slice(0, COLLAPSED);

  return (
    <Card
      title={t('log.title')}
      extra={
        entries.length > COLLAPSED && (
          <Button type="link" size="small" onClick={() => setExpanded((v) => !v)}>
            {expanded ? t('log.collapse') : t('log.all')}
          </Button>
        )
      }
    >
      {shown.length ? (
        <Timeline
          items={shown.map((entry) => ({
            key: entry.id,
            title: formatDate(entry.at, 'dateTime'),
            content: t(`log.${entry.action}`, {
              actor: entry.actor,
              ...entry.params,
              role: roleName({ name: entry.params.role ?? '', system: systemRole(entry.params.role) }),
            }),
          }))}
        />
      ) : (
        <Typography.Text type="secondary">{t('log.empty')}</Typography.Text>
      )}
    </Card>
  );
}
