import { useQuery } from '@tanstack/react-query';
import { LIST_PAGINATION, Pill } from '@uzcard/ui';
import { Alert, Button, Card, Checkbox, Flex, Skeleton, Table, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { terminalsApi } from '@/features/terminals/api';
import { useProductChange, useTerminalRights } from '@/features/terminals/hooks';
import { useOfferItem, useTermLabel } from '@/features/terminals/labels';
import type { PreviewRow, TerminalRow } from '@/features/terminals/types';
import { useMerchantId } from '@/shared/session/useSession';
import { useComingSoonPreview } from '@/shared/ui/comingSoonPreview';
import type { InstallmentTerm } from '@/shared/types/domain';
import type { ProductInfo } from '../types';
import styles from '../products.module.css';

interface Props {
  info: ProductInfo;
  terminals: TerminalRow[];
  /** Already connected somewhere: «Подключить на других терминалах». */
  more: boolean;
  onDone: () => void;
}

/**
 * Islamic installment on one screen: terms, eligible terminals (decided by the
 * server's preview) and a single signature that also accepts the product offer
 * on the first connection.
 */
export function IslamicConnect({ info, terminals, more, onDone }: Props) {
  const { t } = useTranslation(['products', 'common', 'terminals']);
  const merchantId = useMerchantId();
  const termLabel = useTermLabel();
  const offerLabel = useOfferItem();
  const rights = useTerminalRights();
  // The catalogue's default term is always on and cannot be removed.
  const defaultTerm = info.defaultTerm as InstallmentTerm;
  const [terms, setTerms] = useState<InstallmentTerm[]>(() => [
    ...new Set([defaultTerm, ...info.terms.filter((x) => x <= 6)]),
  ]);
  const [picked, setPicked] = useState<string[] | null>(null);

  const allTids = useMemo(() => terminals.map((x) => x.tid), [terminals]);
  const request = { action: 'connect' as const, product: 'islamic' as const, tids: allTids };
  const inPreview = useComingSoonPreview();
  const preview = useQuery({
    queryKey: ['terminals', merchantId, 'preview', request],
    queryFn: () => terminalsApi.preview(merchantId, request),
    enabled: !inPreview,
  });

  const offer = preview.data?.offerRequired;
  const offerItem = offer ? offerLabel('islamic', offer.version) : undefined;
  const change = useProductChange(offerItem);

  const rows = preview.data?.rows ?? [];
  const eligible = rows.filter((r) => !r.skip).map((r) => r.tid);
  const selected = picked ?? eligible;
  const termsText = [...terms].sort((a, b) => a - b).join(', ');

  const submit = () =>
    change.mutate(
      {
        action: 'connect',
        product: 'islamic',
        tids: selected,
        terms: terms.filter((x) => x !== defaultTerm),
      },
      { onSuccess: onDone },
    );

  const limits = info.issuerLimits
    .map((l) => t('wizard.issuerLimit', { bank: l.bank, term: l.maxTerm }))
    .join(', ');

  return (
    <div className={styles.layout}>
      <Card title={more ? t('wizard.titleMore') : t('wizard.titleFirst')}>
        <Flex vertical gap={20}>
          <Typography.Text type="secondary">{t('wizard.subtitle')}</Typography.Text>

          <Flex vertical gap={8}>
            <Typography.Text strong>{t('wizard.stepTerms')}</Typography.Text>
            <Checkbox.Group<InstallmentTerm>
              value={terms}
              onChange={(next) => setTerms([...new Set([defaultTerm, ...next])])}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              options={info.terms.map((term) => ({
                value: term,
                disabled: term === defaultTerm,
                label: (
                  <span>
                    {termLabel(term)}
                    <span className="muted">
                      {' · '}
                      {term === defaultTerm ? t('wizard.default') : t('wizard.rate')}
                    </span>
                  </span>
                ),
              }))}
            />
            {limits && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {t('wizard.issuerLimits', { limits })}
              </Typography.Text>
            )}
          </Flex>

          <Flex vertical gap={8}>
            <Typography.Text strong>{t('wizard.stepTerminals')}</Typography.Text>
            {preview.isPending ? (
              <Skeleton active />
            ) : (
              <Table<PreviewRow>
                size="small"
                rowKey="tid"
                pagination={LIST_PAGINATION}
                dataSource={rows}
                rowSelection={{
                  selectedRowKeys: selected,
                  onChange: (keys) => setPicked(keys as string[]),
                  getCheckboxProps: (row) => ({ disabled: !!row.skip }),
                }}
                columns={[
                  { key: 'tid', dataIndex: 'tid', render: (tid: string) => <b className="mono">{tid}</b> },
                  {
                    key: 'branch',
                    dataIndex: 'branchName',
                    render: (name: string | null) => name ?? t('terminals:noBranch'),
                  },
                  {
                    key: 'skip',
                    align: 'right',
                    render: (_, row) =>
                      row.skip &&
                      row.skip !== 'not_connected' && (
                        <Pill tone="neutral" plain>
                          {t(`wizard.skip.${row.skip}`)}
                        </Pill>
                      ),
                  },
                ]}
                showHeader={false}
              />
            )}
          </Flex>
        </Flex>
      </Card>

      <Card title={t('wizard.summary')} className={styles.sticky}>
        <Flex vertical gap={12}>
          <dl className={styles.summary}>
            {[
              { key: 'tids', label: t('wizard.summaryTerminals'), value: selected.length },
              {
                key: 'terms',
                label: t('wizard.summaryTerms'),
                value: t('terminals:conditionsShort', { terms: termsText }),
              },
              ...(offerItem
                ? [
                    {
                      key: 'offer',
                      label: t('wizard.summaryOffer'),
                      value: (
                        <>
                          {offerItem}
                          <div className={styles.summaryHint}>{t('terminals:review.offerOnce')}</div>
                        </>
                      ),
                    },
                  ]
                : []),
            ].map((row) => (
              <div key={row.key} className={styles.summaryRow}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          {offerItem && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('wizard.offerAccept')}
            </Typography.Text>
          )}
          {rights.change ? (
            <Button
              type="primary"
              block
              disabled={!selected.length}
              loading={change.isPending}
              onClick={submit}
            >
              {t('wizard.submit')}
            </Button>
          ) : (
            <Alert type="info" showIcon title={t('common:eds.onlyOwner')} />
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t('wizard.note')}
          </Typography.Text>
          {more && (
            <Button type="link" onClick={onDone}>
              {t('wizard.cancel')}
            </Button>
          )}
        </Flex>
      </Card>
    </div>
  );
}
