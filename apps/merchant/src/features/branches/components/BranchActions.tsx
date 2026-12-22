import { DeleteOutlined, EyeInvisibleOutlined, EyeOutlined, MoreOutlined } from '@ant-design/icons';
import { useAction } from '@uzcard/ui';
import { Button, Dropdown, Flex, Modal, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { Branch } from '@/shared/types/entities';
import { branchesApi, branchKeys } from '../api';

interface ArchiveModalProps {
  branch: Branch;
  others: Branch[];
  open: boolean;
  onClose: () => void;
  onDone?: () => void;
}

/** Archiving keeps history; bound terminals move to another branch first. */
function ArchiveModal({ branch, others, open, onClose, onDone }: ArchiveModalProps) {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const { refreshContext } = useSession();
  const [target, setTarget] = useState<string>();
  const needsTarget = branch.terminalIds.length > 0;

  const archive = useAction(() => branchesApi.archive(merchantId, branch.id, target ?? null), {
    invalidate: [branchKeys.all(merchantId)],
    success: t('toast.archived'),
  });

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={t('archive.confirm', { name: branch.name })}
      okText={needsTarget ? t('archive.moveAndArchive') : t('archive.action')}
      okButtonProps={{ danger: true, disabled: needsTarget && !target, loading: archive.isPending }}
      cancelText={t('actions.cancel')}
      onOk={() =>
        archive.mutate(undefined, {
          onSuccess: () => {
            void refreshContext();
            onClose();
            onDone?.();
          },
        })
      }
      destroyOnHidden
    >
      <Flex vertical gap={12}>
        <Typography.Text type="secondary">{t('archive.hint')}</Typography.Text>
        {needsTarget && (
          <Flex vertical gap={6}>
            <Typography.Text>{t('archive.whereTitle', { count: branch.terminalIds.length })}</Typography.Text>
            <Select
              placeholder={t('archive.pick')}
              value={target}
              onChange={setTarget}
              options={others.map((b) => ({ value: b.id, label: b.name }))}
              notFoundContent={t('archive.noOther')}
            />
          </Flex>
        )}
      </Flex>
    </Modal>
  );
}

interface Props {
  branch: Branch;
  /** Live branches the terminals can move to on archiving. */
  others: Branch[];
  /** `menu` — compact row actions in the list; `buttons` — the branch page header. */
  variant?: 'menu' | 'buttons';
  /** The branch was published, hidden or archived. */
  onDone?: () => void;
}

/** Publish / take off the UZCARD app, and archive. */
export function BranchActions({ branch, others, variant = 'menu', onDone }: Props) {
  const { t } = useTranslation('branches');
  const merchantId = useMerchantId();
  const { refreshContext } = useSession();
  const [archiving, setArchiving] = useState(false);
  const invalidate = [branchKeys.all(merchantId)];
  const publish = useAction(() => branchesApi.publish(merchantId, branch.id), {
    invalidate,
    success: t('toast.published'),
  });
  const unpublish = useAction(() => branchesApi.unpublish(merchantId, branch.id), {
    invalidate,
    success: t('toast.unpublished'),
  });

  if (branch.archived) return null;
  const visible = branch.publication.state === 'visible';
  const run = (action: typeof publish) =>
    action.mutate(undefined, {
      onSuccess: () => {
        void refreshContext();
        onDone?.();
      },
    });
  const modal = (
    <ArchiveModal
      branch={branch}
      others={others}
      open={archiving}
      onClose={() => setArchiving(false)}
      onDone={onDone}
    />
  );

  if (variant === 'buttons') {
    return (
      <>
        {visible ? (
          <Button
            icon={<EyeInvisibleOutlined />}
            loading={unpublish.isPending}
            onClick={() => run(unpublish)}
          >
            {t('actions.unpublish')}
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<EyeOutlined />}
            loading={publish.isPending}
            onClick={() => run(publish)}
          >
            {t('actions.publish')}
          </Button>
        )}
        <Button icon={<DeleteOutlined />} onClick={() => setArchiving(true)}>
          {t('archive.action')}
        </Button>
        {modal}
      </>
    );
  }

  return (
    <>
      <Flex gap={6} justify="flex-end" align="center">
        {!visible && (
          <Button size="small" loading={publish.isPending} onClick={() => run(publish)}>
            {t('actions.publish')}
          </Button>
        )}
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              ...(visible
                ? [{ key: 'unpublish', icon: <EyeInvisibleOutlined />, label: t('actions.unpublish') }]
                : []),
              { key: 'archive', icon: <DeleteOutlined />, label: t('archive.action'), danger: true },
            ],
            onClick: ({ key }) => (key === 'archive' ? setArchiving(true) : run(unpublish)),
          }}
        >
          <Button
            size="small"
            type="text"
            icon={<MoreOutlined />}
            loading={unpublish.isPending}
            aria-label={t('actions.more', { name: branch.name })}
          />
        </Dropdown>
      </Flex>
      {modal}
    </>
  );
}
