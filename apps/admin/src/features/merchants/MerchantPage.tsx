import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Tabs } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '@/shared/auth/useAuth';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { merchantKeys, merchantQueries, merchantsApi } from './api';
import { BranchesTab } from './card/BranchesTab';
import { JournalTab } from './card/JournalTab';
import { OffersTab } from './card/OffersTab';
import { OverviewTab } from './card/OverviewTab';
import { TerminalsTab } from './card/TerminalsTab';
import { UsersTab } from './card/UsersTab';
import { useBindingLabel } from './labels';
import type { MerchantDetails, MerchantWithCategory } from './types';
import { formatDate, PageHeader, QueryState, ReasonModal, useAction, useUrlFilters } from '@uzcard/ui';

function PendingBanner({ merchant }: { merchant: Pick<MerchantDetails, 'pendingApproval'> }) {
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

function MerchantView({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const { can } = useAuth();
  const navigate = useNavigate();
  const bindingLabel = useBindingLabel();
  const [filters, setFilters] = useUrlFilters({ tab: 'overview' });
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

      <Tabs
        activeKey={filters.tab}
        onChange={(tab) => setFilters({ tab })}
        items={[
          {
            key: 'overview',
            label: t('detail.tabs.overview'),
            children: <OverviewTab merchant={merchant} />,
          },
          {
            key: 'branches',
            label: t('detail.tabs.branches', { count: merchant.branchList.length }),
            children: <BranchesTab merchant={merchant} />,
          },
          {
            key: 'terminals',
            label: t('detail.tabs.terminals', { count: merchant.terminalList.length }),
            children: <TerminalsTab merchant={merchant} />,
          },
          {
            key: 'users',
            label: t('detail.tabs.users', { count: merchant.users.length }),
            children: <UsersTab merchant={merchant} />,
          },
          { key: 'offers', label: t('detail.tabs.offers'), children: <OffersTab merchant={merchant} /> },
          { key: 'journal', label: t('detail.tabs.journal'), children: <JournalTab merchant={merchant} /> },
        ]}
      />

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
