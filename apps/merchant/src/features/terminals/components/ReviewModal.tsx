import { useQuery } from '@tanstack/react-query';
import { MODAL_TABLE_SCROLL, PHONE_QUERY, useMediaQuery } from '@uzcard/ui';
import { Alert, Descriptions, Flex, Modal, Skeleton, Table, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useProductInfo } from '@/features/products/api';
import { useMerchantId } from '@/shared/session/useSession';
import { isInstallment } from '@/shared/types/domain';
import { terminalsApi } from '../api';
import { useProductChange } from '../hooks';
import { useOfferItem, useProductName } from '../labels';
import type { ChangeRequest, PreviewRow } from '../types';
import { previewColumns } from './previewColumns';

interface Props {
  request: ChangeRequest | null;
  onClose: () => void;
  /** The change was signed and sent. */
  onDone?: () => void;
}

/** «Подтвердите изменения»: what will change, what is skipped and why, then one signature. */
export function ReviewModal({ request, onClose, onDone }: Props) {
  const { t } = useTranslation(['terminals', 'common', 'ui']);
  const merchantId = useMerchantId();
  const productName = useProductName();
  const offerLabel = useOfferItem();
  const phone = useMediaQuery(PHONE_QUERY);

  const preview = useQuery({
    queryKey: ['terminals', merchantId, 'preview', request],
    queryFn: () => terminalsApi.preview(merchantId, request!),
    enabled: !!request,
    gcTime: 0,
  });

  // TezQR has no offer: the server answers `offerRequired: null` and the step is left out.
  const offer = preview.data?.offerRequired;
  const offerItem =
    offer && request && isInstallment(request.product)
      ? offerLabel(request.product, offer.version)
      : undefined;
  const change = useProductChange(offerItem);
  const info = useProductInfo(request?.product);

  if (!request) return null;

  const eligible = preview.data?.rows.filter((r) => !r.skip) ?? [];
  const join = (terms: number[]) => [...new Set(terms)].sort((a, b) => a - b).join(', ');
  const conditions =
    request.product === 'bnpl'
      ? t('review.conditionsUzcard', {
          pos: join(info?.posTerms ?? []) || '—',
          qr: join(info?.qrTerms ?? []),
          rate: preview.data?.ratePercent ?? info?.ratePercent ?? '',
        })
      : info?.defaultTerm
        ? t('review.conditionsIslamic', {
            terms: join([info.defaultTerm, ...(request.terms ?? [])]),
            default: info.defaultTerm,
          })
        : t('conditionsShort', { terms: join(request.terms ?? info?.terms ?? []) });

  const submit = () =>
    change.mutate(
      { ...request, tids: eligible.map((r) => r.tid) },
      {
        onSuccess: () => {
          onClose();
          onDone?.();
        },
      },
    );

  return (
    <Modal
      open
      width={640}
      title={t('review.title')}
      okText={t('review.sign')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ disabled: !eligible.length, loading: change.isPending }}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">
        {t('review.subtitle', {
          product: productName(request.product),
          action: t(`review.action.${request.action}`),
        })}
      </Typography.Paragraph>

      {preview.isPending ? (
        <Skeleton active />
      ) : (
        <Flex vertical gap={16}>
          <Table<PreviewRow>
            size="small"
            rowKey="tid"
            pagination={false}
            scroll={MODAL_TABLE_SCROLL}
            dataSource={preview.data?.rows}
            columns={previewColumns({
              phone,
              noBranch: t('noBranch'),
              note: (row) => row.skip && t(`review.skip.${row.skip}`),
            })}
            showHeader={false}
          />

          {request.action === 'connect' && isInstallment(request.product) && eligible.length > 0 && (
            <Descriptions
              size="small"
              column={1}
              items={[
                {
                  key: 'conditions',
                  label: t('review.conditions'),
                  children: conditions,
                },
                ...(offerItem ? [{ key: 'offer', label: offerItem, children: t('review.offerOnce') }] : []),
              ]}
            />
          )}

          {!eligible.length && <Alert type="warning" showIcon title={t('review.nothing')} />}
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {request.action === 'connect' ? t('review.noteConnect') : t('review.noteDisable')}
          </Typography.Text>
        </Flex>
      )}
    </Modal>
  );
}
