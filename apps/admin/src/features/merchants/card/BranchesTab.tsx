import { Button, Card, Empty, Flex, Popconfirm, Table, Typography, type TableProps } from 'antd';
import { useAction } from '@uzcard/ui';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantsApi } from '../api';
import type { Branch, BranchView, BranchVisibility, MerchantWithCategory } from '../types';

const secondary = { fontSize: 12 } as const;

const VISIBILITY_TONE: Record<BranchVisibility, 'success' | 'warning' | 'danger'> = {
  live: 'success',
  unpublished: 'warning',
  hidden: 'danger',
};

function branchHours(t: TFunction<'merchants'>, hours: Branch['hours']) {
  return hours ? t(`detail.hours.${hours.days}`, { from: hours.from, to: hours.to }) : null;
}

function PhotosPill({ branch }: { branch: BranchView }) {
  const { t } = useTranslation('merchants');
  if (!branch.photos)
    return (
      <Pill tone="neutral" plain>
        {t('detail.branches.photos.none')}
      </Pill>
    );
  return branch.photosApproved ? (
    <Pill tone="success" plain>
      {t('detail.branches.photos.approved', { n: branch.photos })}
    </Pill>
  ) : (
    <Pill tone="warning" plain>
      {t('detail.branches.photos.pending', { n: branch.photos })}
    </Pill>
  );
}

function VisibilityToggle({ merchantId, branch }: { merchantId: string; branch: BranchView }) {
  const { t } = useTranslation('merchants');
  const toggle = useAction(merchantsApi.setBranchHidden, {
    invalidate: [merchantKeys.detail(merchantId)],
    success: (_, { hidden }) => (hidden ? t('detail.branches.hidden') : t('detail.branches.shown')),
  });

  if (branch.hidden)
    return (
      <Button
        size="small"
        loading={toggle.isPending}
        onClick={() => toggle.mutate({ id: merchantId, branchId: branch.id, hidden: false })}
      >
        {t('detail.branches.show')}
      </Button>
    );
  return (
    <Popconfirm
      title={t('detail.branches.hideConfirm')}
      description={t('detail.branches.hideConsequence')}
      okButtonProps={{ danger: true }}
      onConfirm={() => toggle.mutateAsync({ id: merchantId, branchId: branch.id, hidden: true })}
    >
      <Button size="small" danger>
        {t('detail.branches.hide')}
      </Button>
    </Popconfirm>
  );
}

export function BranchesTab({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common']);
  const { can } = useAuth();

  const columns: TableProps<BranchView>['columns'] = [
    {
      title: t('detail.branches.columns.branch'),
      key: 'branch',
      width: 240,
      render: (_, b) => (
        <Flex vertical>
          <Typography.Text strong>{b.name}</Typography.Text>
          <Typography.Text type="secondary" style={secondary}>
            {b.address}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('detail.branches.columns.place'),
      key: 'place',
      render: (_, b) => (
        <Flex vertical>
          <span>{t(`common:region.${b.region}`)}</span>
          <Typography.Text type="secondary" style={secondary}>
            {b.district}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('detail.branches.columns.location'),
      key: 'location',
      render: (_, b) =>
        b.location ? (
          <span
            className="mono"
            style={secondary}
          >{`${b.location.lat.toFixed(5)}, ${b.location.lng.toFixed(5)}`}</span>
        ) : (
          <Pill tone="warning" plain>
            {t('detail.branches.noLocation')}
          </Pill>
        ),
    },
    {
      title: t('detail.branches.columns.hours'),
      key: 'hours',
      render: (_, b) =>
        branchHours(t, b.hours) ?? (
          <Typography.Text type="secondary">{t('detail.branches.noHours')}</Typography.Text>
        ),
    },
    {
      title: t('detail.branches.columns.photos'),
      key: 'photos',
      render: (_, b) => <PhotosPill branch={b} />,
    },
    {
      title: t('detail.branches.columns.terminals'),
      dataIndex: 'terminals',
      align: 'right',
      render: (count: number) => <span className="mono">{count}</span>,
    },
    {
      title: t('detail.branches.columns.status'),
      key: 'status',
      render: (_, b) => (
        <Flex vertical gap={4} align="start">
          <Pill tone={VISIBILITY_TONE[b.visibility]}>{t(`detail.branches.visibility.${b.visibility}`)}</Pill>
          {b.addedBy.kind === 'agent' && (
            <Typography.Text type="secondary" style={secondary}>
              {t('detail.branches.addedByAgent', { name: b.addedBy.name })}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    ...(can('merchants.manage')
      ? [
          {
            title: t('detail.branches.columns.action'),
            key: 'action',
            align: 'right' as const,
            render: (_: unknown, b: BranchView) => <VisibilityToggle merchantId={merchant.id} branch={b} />,
          },
        ]
      : []),
  ];

  return (
    <Flex vertical gap={12}>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<BranchView>
          rowKey="id"
          columns={columns}
          dataSource={merchant.branchList}
          pagination={false}
          scroll={{ x: 1100 }}
          locale={{ emptyText: <Empty description={t('detail.branches.empty')} /> }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('detail.branches.note')}
      </Typography.Text>
    </Flex>
  );
}
