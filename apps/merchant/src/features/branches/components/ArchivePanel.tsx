import { ConfirmButton, useAction } from '@uzcard/ui';
import { Alert, Flex, Select } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { branchesApi, branchKeys } from '../api';

/** Archiving keeps history; a branch with terminals hands them over to another branch first. */
export function ArchivePanel({ branch, others }: { branch: Branch; others: Branch[] }) {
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

  const button = (
    <ConfirmButton
      confirm={t('archive.confirm', { name: branch.name })}
      onConfirm={run}
      loading={archive.isPending}
      disabled={needsTarget && !target}
    >
      {needsTarget ? t('archive.moveAndArchive') : t('archive.action')}
    </ConfirmButton>
  );

  if (!needsTarget) return button;

  return (
    <Alert
      type="info"
      title={t('archive.whereTitle')}
      description={
        <Flex vertical gap={8} style={{ marginTop: 8 }}>
          <Select
            placeholder={t('archive.pick')}
            value={target}
            onChange={setTarget}
            options={others.map((b) => ({ value: b.id, label: b.name }))}
            notFoundContent={t('archive.noOther')}
          />
          {button}
        </Flex>
      }
    />
  );
}
