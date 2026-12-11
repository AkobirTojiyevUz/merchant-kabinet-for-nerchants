import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Col,
  Flex,
  Popconfirm,
  Row,
  Skeleton,
  Statistic,
  Table,
  Tooltip,
  Typography,
  type TableProps,
} from 'antd';
import { formatDate, formatNumber, PageHeader, ReasonModal, useAction } from '@uzcard/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { merchantKeys, merchantsApi } from '@/features/merchants/api';
import { useTerminalReason } from '@/features/merchants/labels';
import { useAuth } from '@/shared/auth/useAuth';
import type { ProductCode } from '@/shared/types/domain';
import { CommentModal } from './CommentModal';
import { monitoringApi, monitoringKeys, monitoringQueries } from './api';
import type { MonitoringSummary, ReconMismatch, TerminalError, WhitelistState } from './types';

const NAVIGATION = ['navigation'] as const;

function WhitelistBanner({ state }: { state: WhitelistState }) {
  const { t } = useTranslation(['monitoring', 'ui']);
  const { can } = useAuth();
  const toggle = useAction(monitoringApi.setWhitelist, {
    invalidate: [monitoringKeys.all],
    success: (_, enabled) => (enabled ? t('whitelist.resumedToast') : t('whitelist.pausedToast')),
  });
  const pausing = state.enabled;

  return (
    <Alert
      type={pausing ? 'info' : 'error'}
      showIcon
      title={<b>{pausing ? t('whitelist.enabled') : t('whitelist.paused')}</b>}
      description={t('whitelist.rate', { limit: state.rateLimitPerMinute, current: state.currentRate })}
      action={
        can('whitelist.manage') && (
          <Popconfirm
            title={pausing ? t('whitelist.pauseConfirm') : t('whitelist.resumeConfirm')}
            description={pausing ? t('whitelist.pauseConfirmBody') : undefined}
            okButtonProps={{ danger: pausing }}
            onConfirm={() => toggle.mutateAsync(!pausing)}
          >
            <Button danger={pausing} type={pausing ? 'default' : 'primary'} loading={toggle.isPending}>
              {pausing ? t('whitelist.pause') : t('whitelist.resume')}
            </Button>
          </Popconfirm>
        )
      }
    />
  );
}

const KPIS: { key: keyof MonitoringSummary; label: 'kpi.errors' | 'kpi.mismatches' | 'kpi.unfinished' }[] = [
  { key: 'errors', label: 'kpi.errors' },
  { key: 'mismatches', label: 'kpi.mismatches' },
  { key: 'unfinishedRegistrations', label: 'kpi.unfinished' },
];

function KpiRow() {
  const { t } = useTranslation(['monitoring', 'ui']);
  const { can } = useAuth();
  const { data, isPending } = useQuery(monitoringQueries.summary());

  return (
    <Row gutter={[12, 12]}>
      {KPIS.map(({ key, label }) => {
        const card = (
          <Card hoverable={key === 'unfinishedRegistrations'}>
            <Statistic
              title={key === 'unfinishedRegistrations' ? `${t(label)} →` : t(label)}
              value={data ? formatNumber(data[key]) : undefined}
              loading={isPending}
            />
          </Card>
        );
        return (
          <Col key={key} xs={24} md={8}>
            {/* unfinished registrations are worked on their own page */}
            {key === 'unfinishedRegistrations' && can('registrations.view') ? (
              <Link to="/registrations">{card}</Link>
            ) : (
              card
            )}
          </Col>
        );
      })}
    </Row>
  );
}

function ErrorsTable({ whitelistOn }: { whitelistOn: boolean }) {
  const { t } = useTranslation(['monitoring', 'common', 'ui']);
  const { can } = useAuth();
  const reasonText = useTerminalReason();
  const query = useQuery(monitoringQueries.errors());
  const [commenting, setCommenting] = useState<TerminalError | null>(null);

  const retry = useAction(merchantsApi.retryTerminal, {
    invalidate: [monitoringKeys.all, merchantKeys.all, NAVIGATION],
    success: (_, tid) => t('errors.retrySent', { tid }),
  });

  const columns: TableProps<TerminalError>['columns'] = [
    {
      title: t('errors.columns.terminal'),
      key: 'terminal',
      render: (_, e) => (
        <Flex vertical>
          <b className="mono">{e.tid}</b>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t('errors.mid', { mid: e.mid })}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: t('errors.columns.merchant'),
      key: 'merchant',
      render: (_, e) => <Link to={`/merchants/${e.merchantId}`}>{e.merchantName}</Link>,
    },
    {
      title: t('errors.columns.product'),
      dataIndex: 'product',
      render: (p: ProductCode) => <span style={{ whiteSpace: 'nowrap' }}>{t(`common:product.${p}`)}</span>,
    },
    {
      title: t('errors.columns.reason'),
      key: 'reason',
      width: 320,
      render: (_, e) => (
        <Flex vertical style={{ fontSize: 13, whiteSpace: 'normal' }}>
          {reasonText(e.reason)}
          {e.comment && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('errors.commentLabel', { comment: e.comment })}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: t('errors.columns.since'),
      dataIndex: 'since',
      render: (v: string) => formatDate(v, 'short'),
      width: 120,
    },
    {
      title: t('errors.columns.actions'),
      key: 'actions',
      align: 'right',
      render: (_, e) =>
        can('terminals.retry') && (
          <Flex gap={4} justify="flex-end">
            <Tooltip title={whitelistOn ? undefined : t('errors.pausedHint')}>
              <Button
                size="small"
                disabled={!whitelistOn}
                loading={retry.isPending && retry.variables === e.tid}
                onClick={() => retry.mutate(e.tid)}
              >
                {t('ui:actions.retry')}
              </Button>
            </Tooltip>
            <Button size="small" type="link" onClick={() => setCommenting(e)}>
              {t('errors.comment')}
            </Button>
          </Flex>
        ),
    },
  ];

  return (
    <Card title={t('errors.title')} styles={{ body: { padding: 0 } }}>
      <Table<TerminalError>
        rowKey="tid"
        columns={columns}
        dataSource={query.data}
        loading={query.isPending}
        pagination={false}
        scroll={{ x: 900 }}
        locale={{ emptyText: t('errors.empty') }}
      />
      <CommentModal error={commenting} onClose={() => setCommenting(null)} />
    </Card>
  );
}

function MismatchRow({
  mismatch,
  onRemove,
  retryDisabled,
}: {
  mismatch: ReconMismatch;
  onRemove: () => void;
  retryDisabled: boolean;
}) {
  const { t } = useTranslation(['monitoring', 'ui']);
  const { can } = useAuth();
  const retry = useAction(() => monitoringApi.retryMismatch(mismatch.id), {
    invalidate: [monitoringKeys.all],
    success: t('recon.retrySent'),
  });

  return (
    <Flex
      align="center"
      gap={12}
      wrap
      style={{ padding: '12px 0', borderBottom: '1px solid var(--uz-color-border-secondary)' }}
    >
      <Flex vertical style={{ flex: 1, minWidth: 240 }}>
        <b>
          {`TID ${mismatch.tid} · `}
          <Link to={`/merchants/${mismatch.merchantId}`}>{mismatch.merchantName}</Link>
        </b>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {`${t('recon.ours')} «${t(`recon.oursState.${mismatch.ours}`)}» · ${t('recon.processing')}: ${t(`recon.processingState.${mismatch.processing}`)}`}
        </Typography.Text>
      </Flex>
      {can('terminals.retry') && (
        <Button
          size="small"
          disabled={retryDisabled}
          loading={retry.isPending}
          onClick={() => retry.mutate(undefined)}
        >
          {t('recon.retry')}
        </Button>
      )}
      {can('whitelist.manage') && (
        <Button size="small" danger onClick={onRemove}>
          {t('recon.remove')}
        </Button>
      )}
    </Flex>
  );
}

function ReconciliationCard({ whitelistOn }: { whitelistOn: boolean }) {
  const { t } = useTranslation(['monitoring', 'common', 'ui']);
  const query = useQuery(monitoringQueries.reconciliation());
  const [removing, setRemoving] = useState<ReconMismatch | null>(null);
  const remove = useAction(
    ({ id, reason }: { id: string; reason: string }) => monitoringApi.removeMismatch(id, reason),
    {
      invalidate: [['approvals'], NAVIGATION],
      success: t('ui:state.sentForApproval'),
    },
  );
  const items = query.data ?? [];

  return (
    <Card title={t('recon.title', { count: items.length })}>
      {query.isPending ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : items.length ? (
        items.map((m) => (
          <MismatchRow key={m.id} mismatch={m} retryDisabled={!whitelistOn} onRemove={() => setRemoving(m)} />
        ))
      ) : (
        <Typography.Text type="secondary">{t('recon.empty')}</Typography.Text>
      )}
      <ReasonModal
        open={removing !== null}
        title={t('recon.removeTitle', { tid: removing?.tid })}
        description={t('recon.removeDescription', { merchant: removing?.merchantName })}
        danger
        fourEyes
        loading={remove.isPending}
        onClose={() => setRemoving(null)}
        onSubmit={(reason) =>
          removing && remove.mutate({ id: removing.id, reason }, { onSuccess: () => setRemoving(null) })
        }
      />
    </Card>
  );
}

export function MonitoringPage() {
  const { t } = useTranslation(['monitoring', 'ui']);
  const whitelist = useQuery(monitoringQueries.whitelist());
  const whitelistOn = whitelist.data?.enabled ?? true;

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('description')} />
      {whitelist.data ? <WhitelistBanner state={whitelist.data} /> : <Skeleton.Input active block />}
      <KpiRow />
      <ErrorsTable whitelistOn={whitelistOn} />
      <ReconciliationCard whitelistOn={whitelistOn} />
    </div>
  );
}
