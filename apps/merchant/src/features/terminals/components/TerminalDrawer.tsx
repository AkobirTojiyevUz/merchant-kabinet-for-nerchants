import { useQuery } from '@tanstack/react-query';
import { EventTimeline, QueryState, useAction } from '@uzcard/ui';
import { Alert, Button, Card, Drawer, Flex, Grid, Input, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMerchantId } from '@/shared/session/useSession';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import { terminalQueries, terminalsApi } from '../api';
import { useRefreshTerminals, useTerminalRights } from '../hooks';
import { useHistoryText, useProductName } from '../labels';
import type { BranchOption, ChangeRequest, TerminalDetails, TerminalRow } from '../types';
import { IslamicConditions } from './IslamicConditions';
import { ProductActions } from './ProductActions';
import { ProductStatus } from './ProductStatus';
import { ReviewModal } from './ReviewModal';

function ProductBlock({
  terminal,
  product,
  onReview,
}: {
  terminal: TerminalRow;
  product: ProductCode;
  onReview: (r: ChangeRequest) => void;
}) {
  const productName = useProductName();
  const rights = useTerminalRights();
  const islamic = product === 'islamic' ? terminal.products.islamic : null;

  return (
    <Card
      size="small"
      title={productName(product)}
      extra={<ProductActions terminal={terminal} product={product} onReview={onReview} />}
    >
      <Flex vertical gap={16}>
        <ProductStatus terminal={terminal} product={product} />
        {islamic && islamic.status !== 'rejected' && (
          <IslamicConditions tid={terminal.tid} conditions={islamic.conditions} editable={rights.change} />
        )}
      </Flex>
    </Card>
  );
}

function BranchBinding({ terminal, branches }: { terminal: TerminalRow; branches: BranchOption[] }) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const rights = useTerminalRights();
  const refresh = useRefreshTerminals();
  const [branchId, setBranchId] = useState(terminal.branch?.id);

  const bind = useAction((id: string) => terminalsApi.bindBranch(merchantId, terminal.tid, id), {
    success: (_, id) =>
      t('drawer.branchDone', { tid: terminal.tid, branch: branches.find((b) => b.id === id)?.name ?? '' }),
  });

  return (
    <Flex vertical gap={8}>
      <Typography.Text strong>{t('drawer.branchTitle')}</Typography.Text>
      <Flex gap={8} wrap>
        <Select
          value={branchId}
          onChange={setBranchId}
          placeholder={t('drawer.branchPlaceholder')}
          disabled={!rights.bindBranch}
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
          style={{ flex: 1, minWidth: 220 }}
        />
        {rights.bindBranch && (
          <Button
            disabled={!branchId || branchId === terminal.branch?.id}
            loading={bind.isPending}
            onClick={() => branchId && bind.mutate(branchId, { onSuccess: () => void refresh() })}
          >
            {terminal.branch ? t('drawer.move') : t('drawer.bind')}
          </Button>
        )}
      </Flex>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('drawer.branchNote')}
      </Typography.Text>
    </Flex>
  );
}

function TerminalName({ terminal }: { terminal: TerminalRow }) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const rights = useTerminalRights();
  const refresh = useRefreshTerminals();
  const [value, setValue] = useState(terminal.name ?? '');
  const changed = value.trim() !== (terminal.name ?? '');

  const rename = useAction((name: string) => terminalsApi.rename(merchantId, terminal.tid, name), {
    success: (_, name) => (name.trim() ? t('name.saved', { name: name.trim() }) : t('name.cleared')),
  });
  const save = () => changed && rename.mutate(value, { onSuccess: () => void refresh() });

  return (
    <Flex vertical gap={8}>
      <Typography.Text strong>{t('name.title')}</Typography.Text>
      <Flex gap={8} wrap>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={40}
          showCount
          placeholder={t('name.placeholder')}
          disabled={!rights.manage}
          aria-label={t('name.title')}
          onPressEnter={save}
          style={{ flex: 1, minWidth: 220 }}
        />
        {rights.manage && (
          <Button disabled={!changed} loading={rename.isPending} onClick={save}>
            {t('name.save')}
          </Button>
        )}
      </Flex>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('name.note')}
      </Typography.Text>
    </Flex>
  );
}

function History({ details }: { details: TerminalDetails }) {
  const { t } = useTranslation('terminals');
  const historyText = useHistoryText();

  return (
    <Flex vertical gap={8}>
      <Typography.Text strong>{t('drawer.history')}</Typography.Text>
      {details.history.length ? (
        <EventTimeline
          events={details.history.map((entry, i) => ({
            key: `${entry.at}-${i}`,
            at: entry.at,
            text: [historyText(entry), entry.actor].filter(Boolean).join(' · '),
          }))}
        />
      ) : (
        <Typography.Text type="secondary">{t('drawer.historyEmpty')}</Typography.Text>
      )}
    </Flex>
  );
}

interface Props {
  tid: string | null;
  branches: BranchOption[];
  onClose: () => void;
}

/** «Карточка терминала»: name, products, Islamic terms, branch binding and history. */
export function TerminalDrawer({ tid, branches, onClose }: Props) {
  const { t } = useTranslation('terminals');
  const merchantId = useMerchantId();
  const screens = Grid.useBreakpoint();
  const rights = useTerminalRights();
  const [review, setReview] = useState<ChangeRequest | null>(null);
  const query = useQuery({ ...terminalQueries.detail(merchantId, tid ?? ''), enabled: !!tid });
  const terminal = query.data?.terminal;

  return (
    <Drawer
      open={!!tid}
      onClose={onClose}
      size={screens.md ? 640 : '100%'}
      title={
        terminal?.name ? t('drawer.titleNamed', { tid, name: terminal.name }) : t('drawer.title', { tid })
      }
      destroyOnHidden
    >
      <QueryState query={query}>
        {(details) => (
          <Flex vertical gap={20}>
            {terminal && (
              <Typography.Text type="secondary">
                {t('drawer.meta', {
                  branch: terminal.branch?.name ?? t('noBranch'),
                  bank: terminal.acquirerBank,
                  mid: terminal.mid,
                  model: terminal.model,
                })}
              </Typography.Text>
            )}
            <TerminalName key={details.terminal.name ?? ''} terminal={details.terminal} />
            {rights.readOnlyNote && <Alert type="info" showIcon title={t('readOnlyNote')} />}
            {PRODUCTS.map((product) => (
              <ProductBlock
                key={product}
                terminal={details.terminal}
                product={product}
                onReview={setReview}
              />
            ))}
            <BranchBinding
              key={details.terminal.branch?.id ?? 'none'}
              terminal={details.terminal}
              branches={branches}
            />
            <Link to={`/cabinet/operations?tid=${details.terminal.tid}`}>{t('drawer.operations')}</Link>
            <History details={details} />
          </Flex>
        )}
      </QueryState>
      <ReviewModal request={review} onClose={() => setReview(null)} />
    </Drawer>
  );
}
