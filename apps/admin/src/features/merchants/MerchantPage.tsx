import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Descriptions, Flex, Row, Table, Typography, type TableProps } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '@/shared/auth/useAuth';
import type { ProductCode } from '@/shared/types/domain';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantQueries, merchantsApi } from './api';
import { useBindingLabel, useTerminalReason } from './labels';
import type { MerchantDetails, Terminal } from './types';
import {
  formatDate,
  formatInn,
  formatPhone,
  PageHeader,
  QueryState,
  ReasonModal,
  useAction,
} from '@uzcard/ui';

const ALL_PRODUCTS: ProductCode[] = ['uzcard', 'islamic'];

function PendingBanner({ merchant }: { merchant: MerchantDetails }) {
  const { t } = useTranslation(['merchants', 'approvals', 'common', 'ui']);
  const { user } = useAuth();
  const approval = merchant.pendingApproval;
  if (!approval) return null;

  return (
    <Alert
      type="warning"
      showIcon
      title={t('detail.pendingTitle', { action: t(`approvals:kind.${approval.kind}`) })}
      description={
        <>
          {t('detail.pendingBody', {
            reason: approval.reason,
            author: approval.createdBy.name,
            date: formatDate(approval.createdAt, 'short'),
          })}
          {approval.createdBy.id === user?.id && <div className="muted">{t('ui:fourEyes.ownAction')}</div>}
        </>
      }
    />
  );
}

function ProfileCard({ merchant }: { merchant: MerchantDetails }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);

  return (
    <Card title={t('detail.profile')}>
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'inn', label: t('detail.inn'), children: formatInn(merchant.inn) },
          { key: 'director', label: t('detail.director'), children: merchant.director },
          { key: 'phone', label: t('detail.phone'), children: formatPhone(merchant.phone) },
          { key: 'region', label: t('detail.region'), children: t(`common:region.${merchant.region}`) },
          { key: 'registered', label: t('detail.registered'), children: formatDate(merchant.registeredAt) },
        ]}
      />

      <Typography.Title level={5}>{t('detail.offers')}</Typography.Title>
      <Flex vertical gap={8}>
        {merchant.offers.map((offer) => (
          <Flex
            key={`${offer.document}-${offer.version}`}
            justify="space-between"
            gap={8}
            wrap
            style={{ fontSize: 13 }}
          >
            <span>{t(`common:offerDocument.${offer.document}`)}</span>
            {offer.signedAt ? (
              <span className="muted">
                {t('detail.signed', { version: offer.version, date: formatDate(offer.signedAt) })}
              </span>
            ) : (
              <Pill tone="warning">{`v${offer.version} · ${t('detail.notSigned', { date: formatDate(offer.signDeadline) })}`}</Pill>
            )}
          </Flex>
        ))}
      </Flex>

      <Typography.Title level={5}>{t('detail.products')}</Typography.Title>
      <Flex vertical gap={4} style={{ fontSize: 13 }}>
        {ALL_PRODUCTS.map((code) => (
          <span key={code} className={merchant.products.includes(code) ? undefined : 'muted'}>
            {t(`common:product.${code}`)}
            {!merchant.products.includes(code) && ` — ${t('detail.notConnected')}`}
          </span>
        ))}
      </Flex>
    </Card>
  );
}

function TerminalsCard({ merchant }: { merchant: MerchantDetails }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const { can } = useAuth();
  const reasonText = useTerminalReason();
  const retry = useAction(merchantsApi.retryTerminal, {
    invalidate: [merchantKeys.detail(merchant.id), ['navigation']],
    success: (_, tid) => t('detail.retryDone', { tid }),
  });

  const columns: TableProps<Terminal>['columns'] = [
    { title: t('detail.terminalColumns.tid'), dataIndex: 'tid', className: 'mono' },
    {
      title: t('detail.terminalColumns.product'),
      dataIndex: 'product',
      render: (p: ProductCode) => t(`common:product.${p}`),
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
      render: (_, terminal) =>
        terminal.status === 'error' &&
        can('terminals.retry') && (
          <Button
            size="small"
            loading={retry.isPending && retry.variables === terminal.tid}
            onClick={() => retry.mutate(terminal.tid)}
          >
            {t('ui:actions.retry')}
          </Button>
        ),
    },
  ];

  return (
    <Card
      title={t('detail.terminals')}
      extra={<span className="muted">{`${merchant.terminals.active} / ${merchant.terminals.total}`}</span>}
      styles={{ body: { padding: 0 } }}
    >
      <Table<Terminal>
        rowKey="tid"
        columns={columns}
        dataSource={merchant.terminalList}
        pagination={false}
        scroll={{ x: 600 }}
      />
      <Typography.Paragraph type="secondary" style={{ padding: '12px 16px', margin: 0, fontSize: 12 }}>
        {t('detail.legend')}
      </Typography.Paragraph>
    </Card>
  );
}

function MerchantView({ merchant }: { merchant: MerchantDetails }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const { can } = useAuth();
  const navigate = useNavigate();
  const bindingLabel = useBindingLabel();
  const [modal, setModal] = useState<'block' | 'unblock' | null>(null);

  const blocked = merchant.status === 'blocked';
  const toggleBlock = useAction(
    (reason: string) => (blocked ? merchantsApi.unblock : merchantsApi.block)(merchant.id, reason),
    {
      invalidate: [merchantKeys.all, ['approvals'], ['navigation']],
      success: t('ui:state.sentForApproval'),
    },
  );
  const canManage = can('merchants.manage') && !merchant.pendingApproval;

  return (
    <>
      <PageHeader
        back={{ to: '/merchants', label: t('detail.back') }}
        title={merchant.name}
        meta={
          <>
            <StatusBadge group="merchant" value={merchant.status} />
            <span className="muted">
              {t('detail.channelMeta', {
                channel: bindingLabel(merchant.binding),
                date: formatDate(merchant.binding.since),
              })}
            </span>
          </>
        }
        extra={
          canManage && (
            <>
              <Button onClick={() => navigate(`/merchants/${merchant.id}/channel`)}>
                {t('detail.changeChannel')}
              </Button>
              <Button danger={!blocked} onClick={() => setModal(blocked ? 'unblock' : 'block')}>
                {blocked ? t('detail.unblock') : t('detail.block')}
              </Button>
            </>
          )
        }
      />

      <PendingBanner merchant={merchant} />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={8}>
          <ProfileCard merchant={merchant} />
        </Col>
        <Col xs={24} xl={16}>
          <TerminalsCard merchant={merchant} />
        </Col>
      </Row>

      <ReasonModal
        open={modal !== null}
        title={modal === 'unblock' ? t('detail.unblockTitle') : t('detail.blockTitle')}
        description={modal === 'unblock' ? t('detail.unblockConsequence') : t('detail.blockConsequence')}
        danger={modal === 'block'}
        fourEyes
        loading={toggleBlock.isPending}
        onClose={() => setModal(null)}
        onSubmit={(reason) => toggleBlock.mutate(reason, { onSuccess: () => setModal(null) })}
      />
    </>
  );
}

export function MerchantPage() {
  const { id = '' } = useParams();
  const query = useQuery(merchantQueries.detail(id));

  return (
    <div className="page">
      <QueryState query={query}>{(merchant) => <MerchantView merchant={merchant} />}</QueryState>
    </div>
  );
}
