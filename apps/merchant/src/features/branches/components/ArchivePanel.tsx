import { ConfirmButton, useAction } from '@uzcard/ui';
import { Collapse, Flex, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { branchesApi, branchKeys } from '../api';

function ArchiveAction({ branch, others }: { branch: Branch; others: Branch[] }) {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const navigate = useNavigate();
  const { refreshContext } = useSession();
  const [target, setTarget] = useState<string>();
  const needsTarget = branch.terminalIds.length > 0;

  const archive = useAction(() => branchesApi.archive(merchantId, branch.id, target ?? null), {
    invalidate: [branchKeys.all(merchantId)],
    success: t('toast.archived'),
  });

  const run = () =>
    archive.mutate(undefined, {
      onSuccess: () => {
        void refreshContext();
        void navigate('/cabinet/branches');
      },
    });

  return (
    <Flex vertical gap={12} align="start">
      <Typography.Text type="secondary">{t('archive.hint')}</Typography.Text>
      {needsTarget && (
        <Flex vertical gap={6} style={{ width: '100%', maxWidth: 360 }}>
          <Typography.Text>{t('archive.whereTitle')}</Typography.Text>
          <Select
            placeholder={t('archive.pick')}
            value={target}
            onChange={setTarget}
            options={others.map((b) => ({ value: b.id, label: b.name }))}
            notFoundContent={t('archive.noOther')}
          />
        </Flex>
      )}
      <ConfirmButton
        danger
        confirm={t('archive.confirm', { name: branch.name })}
        onConfirm={run}
        loading={archive.isPending}
        disabled={needsTarget && !target}
      >
        {needsTarget ? t('archive.moveAndArchive') : t('archive.action')}
      </ConfirmButton>
    </Flex>
  );
}

/** Archiving keeps history; collapsed by default so it is never the first thing on the form. */
export function ArchivePanel({ branch, others }: { branch: Branch; others: Branch[] }) {
  const { t } = useTranslation('branches');
  return (
    <Collapse
      items={[
        {
          key: 'danger',
          label: <Typography.Text type="secondary">{t('archive.dangerZone')}</Typography.Text>,
          children: <ArchiveAction branch={branch} others={others} />,
        },
      ]}
    />
  );
}
