import { useQuery } from '@tanstack/react-query';
import { EventTimeline } from '@uzcard/ui';
import { Card, Empty, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import type { SystemRole } from '@/shared/types/domain';
import { staffQueries } from '../api';
import { useRoleName } from '../useRoleName';

const SYSTEM_ROLES: readonly SystemRole[] = ['owner', 'manager', 'accountant', 'cashier'];

/** Log entries carry a system role code or the custom role's own name. */
const systemRole = (value: string | undefined) => SYSTEM_ROLES.find((r) => r === value) ?? null;

export function StaffLog() {
  const { t } = useTranslation('staff');
  const roleName = useRoleName();
  const merchantId = useMerchantId();
  const log = useQuery(staffQueries.log(merchantId));
  const entries = log.data ?? [];

  return (
    <Card>
      {log.isPending ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : entries.length ? (
        <EventTimeline
          events={entries.map((entry) => ({
            key: entry.id,
            at: entry.at,
            text: t(`log.${entry.action}`, {
              actor: entry.actor,
              ...entry.params,
              role: roleName({ name: entry.params.role ?? '', system: systemRole(entry.params.role) }),
            }),
          }))}
        />
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('log.empty')} />
      )}
    </Card>
  );
}
