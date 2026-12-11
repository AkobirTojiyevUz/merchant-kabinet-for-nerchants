import { Button, Card, Flex, Table, Typography, type TableProps } from 'antd';
import { ReasonModal, useAction } from '@uzcard/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantsApi } from '../api';
import { useTerminalReason } from '../labels';
import type { MerchantWithCategory, Terminal } from '../types';

function TerminalAction({
  merchant,
  terminal,
  onSuspend,
}: {
  merchant: MerchantWithCategory;
  terminal: Terminal;
  onSuspend: (tid: string) => void;
}) {
  const { t } = useTranslation(['merchants', 'ui']);
  const { can } = useAuth();
  const invalidate = [merchantKeys.detail(merchant.id), ['navigation']] as const;
  const retry = useAction(merchantsApi.retryTerminal, {
    invalidate,
    success: (_, tid) => t('detail.retryDone', { tid }),
  });
  const resume = useAction(merchantsApi.resumeTerminal, { invalidate, success: t('detail.resumed') });

  if (terminal.awaitingApproval) return <Pill tone="warning">{t('detail.awaitingApproval')}</Pill>;
  if (terminal.status === 'error' && can('terminals.retry'))
    return (
      <Button size="small" loading={retry.isPending} onClick={() => retry.mutate(terminal.tid)}>
        {t('ui:actions.retry')}
      </Button>
    );
  if (!can('merchants.manage') || merchant.status === 'blocked') return null;
  if (terminal.reason === 'admin_suspended')
    return (
      <Button
        size="small"
        type="primary"
        loading={resume.isPending}
        onClick={() => resume.mutate(terminal.tid)}
      >
        {t('detail.resume')}
      </Button>
    );
  if (terminal.status === 'active')
    return (
      <Button size="small" danger onClick={() => onSuspend(terminal.tid)}>
        {t('detail.suspend')}
      </Button>
    );
  return null;
}

export function TerminalsTab({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const reasonText = useTerminalReason();
  const [suspending, setSuspending] = useState<string | null>(null);
  const suspend = useAction(merchantsApi.suspendTerminal, {
    invalidate: [merchantKeys.detail(merchant.id), ['approvals'], ['navigation']],
    success: t('ui:state.sentForApproval'),
  });
  const branchName = (id: string | null) =>
    merchant.branchList.find((b) => b.id === id)?.name ?? t('detail.noBranch');

  const columns: TableProps<Terminal>['columns'] = [
    { title: t('detail.terminalColumns.tid'), dataIndex: 'tid', className: 'mono' },
    {
      title: t('detail.terminalColumns.branch'),
      dataIndex: 'branchId',
      render: (id: string | null) =>
        id ? branchName(id) : <Typography.Text type="secondary">{branchName(null)}</Typography.Text>,
    },
    {
      title: t('detail.terminalColumns.product'),
      dataIndex: 'product',
      render: (product: Terminal['product']) => (product ? t(`common:product.${product}`) : '—'),
    },
    {
      title: t('detail.terminalColumns.status'),
      key: 'status',
      render: (_, terminal) => (
        <Flex vertical gap={4} align="start">
          <StatusBadge group="terminal" value={terminal.status} />
          {terminal.reason && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {reasonText(terminal.reason, terminal.reasonParams)}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: t('detail.terminalColumns.action'),
      key: 'action',
      align: 'right',
      render: (_, terminal) => (
        <TerminalAction merchant={merchant} terminal={terminal} onSuspend={setSuspending} />
      ),
    },
  ];

  return (
    <Flex vertical gap={12}>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Terminal>
          rowKey="tid"
          columns={columns}
          dataSource={merchant.terminalList}
          pagination={false}
          scroll={{ x: 760 }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('detail.terminalsNote')}
      </Typography.Text>

      <ReasonModal
        open={suspending !== null}
        title={t('detail.suspendTitle', { tid: suspending })}
        description={t('detail.suspendConsequence')}
        danger
        fourEyes
        loading={suspend.isPending}
        onClose={() => setSuspending(null)}
        onSubmit={(reason) =>
          suspending && suspend.mutate({ tid: suspending, reason }, { onSuccess: () => setSuspending(null) })
        }
      />
    </Flex>
  );
}
