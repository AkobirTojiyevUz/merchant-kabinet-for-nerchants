import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Descriptions, Flex, Row, Table, Typography, type TableProps } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '@/shared/auth/useAuth';
import type { ProductCode } from '@/shared/types/domain';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantQueries, merchantsApi } from './api';
import { useBindingLabel, useTerminalReason } from './labels';
import type { MerchantDetails, MerchantWithCategory, Terminal } from './types';
import {
  CategoryPolicy,
  formatDate,
  formatInn,
  formatPhone,
  PageHeader,
  QueryState,
  ReasonModal,
  useAction,
  useLocalizedName,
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

function ProfileCard({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const localized = useLocalizedName();
  const { subcategory } = merchant;

  return (
    <Card title={t('detail.profile')}>
      <Descriptions
        column={1}
        size="small"
        items={[
          {
            key: 'inn',
            label: t('detail.inn'),
            children: <span className="mono">{formatInn(merchant.inn)}</span>,
          },
          {
            key: 'category',
            label: t('detail.category'),
            children: subcategory ? (
              <Flex gap={6} wrap align="center">
                <span>{`${localized(subcategory.name)} · MCC ${subcategory.mcc}`}</span>
                {subcategory.acceptance !== 'allowed' && (
                  <CategoryPolicy kind="acceptance" value={subcategory.acceptance} />
                )}
              </Flex>
            ) : (
              '—'
            ),
          },
          { key: 'director', label: t('detail.director'), children: merchant.director },
          { key: 'phone', label: t('detail.phone'), children: formatPhone(merchant.phone) },
          { key: 'region', label: t('detail.region'), children: t(`common:region.${merchant.region}`) },
          { key: 'registered', label: t('detail.registered'), children: formatDate(merchant.registeredAt) },
        ]}
      />

      <FactList
        title={t('detail.offers')}
        rows={merchant.offers.map((offer) => ({
          key: `${offer.document}-${offer.version}`,
          label: t(`common:offerDocument.${offer.document}`),
          caption: `v${offer.version}`,
          value: offer.signedAt ? (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('detail.signed', { version: offer.version, date: formatDate(offer.signedAt) })}
            </Typography.Text>
          ) : (
            <Pill tone="warning" plain>
              {t('detail.notSigned', { date: formatDate(offer.signDeadline) })}
            </Pill>
          ),
        }))}
      />

      <FactList
        title={t('detail.products')}
        rows={ALL_PRODUCTS.map((code) => ({
          key: code,
          label: t(`common:product.${code}`),
          value: merchant.products.includes(code) ? (
            <Pill tone="success">{t('detail.connected')}</Pill>
          ) : (
            <Pill tone="neutral">{t('detail.notConnected')}</Pill>
          ),
        }))}
      />
    </Card>
  );
}

interface FactRow {
  key: string;
  label: ReactNode;
  caption?: ReactNode;
  value: ReactNode;
}

/** Label on the left, state on the right — one row per document or product. */
function FactList({ title, rows }: { title: ReactNode; rows: FactRow[] }) {
  return (
    <>
      <Typography.Title level={5} style={{ marginTop: 20 }}>
        {title}
      </Typography.Title>
      <Flex vertical>
        {rows.map((row) => (
          <Flex
            key={row.key}
            justify="space-between"
            align="center"
            gap={12}
            style={{ padding: '8px 0', borderTop: '1px solid var(--color-border)' }}
          >
            <Flex vertical style={{ minWidth: 0 }}>
              <span style={{ fontSize: 13 }}>{row.label}</span>
              {row.caption && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {row.caption}
                </Typography.Text>
              )}
            </Flex>
            <div style={{ flex: 'none', textAlign: 'right' }}>{row.value}</div>
          </Flex>
        ))}
      </Flex>
    </>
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

  // with a single product every row would repeat it, so the column only appears for mixed fleets
  const mixedProducts = new Set(merchant.terminalList.map((term) => term.product)).size > 1;

  const columns: TableProps<Terminal>['columns'] = [
    { title: t('detail.terminalColumns.tid'), dataIndex: 'tid', className: 'mono' },
    ...(mixedProducts
      ? [
          {
            title: t('detail.terminalColumns.product'),
            dataIndex: 'product',
            render: (p: ProductCode) => t(`common:product.${p}`),
          },
        ]
      : []),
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
        scroll={{ x: 520 }}
      />
    </Card>
  );
}

function MerchantView({ merchant }: { merchant: MerchantWithCategory }) {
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
