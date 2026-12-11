import { Card, Flex, Table, Typography, type TableProps } from 'antd';
import { formatDate } from '@uzcard/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { OfferDocument, ProductCode } from '@/shared/types/domain';
import { Pill } from '@/shared/ui/StatusBadge';
import type { MerchantWithCategory } from '../types';

const PRODUCTS: ProductCode[] = ['uzcard', 'islamic'];

interface OfferRow {
  key: string;
  document: OfferDocument;
  version: string;
  accepted: ReactNode;
  status: ReactNode;
}

export function OffersTab({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common']);

  const signedRows: OfferRow[] = merchant.offers.map((offer) => {
    const platform = offer.document === 'platform';
    return {
      key: `${offer.document}-${offer.version}`,
      document: offer.document,
      version: offer.version,
      accepted: offer.signedAt
        ? t(platform ? 'detail.offers.byCheckbox' : 'detail.offers.byEds', {
            date: formatDate(offer.signedAt),
          })
        : t('detail.offers.deadline', { date: formatDate(offer.signDeadline) }),
      status: offer.signedAt ? (
        <Pill tone="success">{t(platform ? 'detail.offers.accepted' : 'detail.offers.signed')}</Pill>
      ) : (
        <Pill tone="warning">{t('detail.offers.notSigned', { date: formatDate(offer.signDeadline) })}</Pill>
      ),
    };
  });

  // a product offer appears only after the first connection; until then the row says how it will be signed
  const pendingProducts: OfferRow[] = PRODUCTS.filter(
    (code) => !merchant.offers.some((o) => o.document === code),
  ).map((code) => ({
    key: code,
    document: code,
    version: '—',
    accepted: <Typography.Text type="secondary">{t('detail.offers.onFirstConnection')}</Typography.Text>,
    status: <Pill tone="neutral">{t('detail.offers.notConnected')}</Pill>,
  }));

  const columns: TableProps<OfferRow>['columns'] = [
    {
      title: t('detail.offers.columns.document'),
      dataIndex: 'document',
      render: (document: OfferDocument) => t(`common:offerDocument.${document}`),
    },
    { title: t('detail.offers.columns.version'), dataIndex: 'version', className: 'mono' },
    { title: t('detail.offers.columns.accepted'), dataIndex: 'accepted' },
    { title: t('detail.offers.columns.status'), dataIndex: 'status' },
  ];

  return (
    <Flex vertical gap={12}>
      <Card styles={{ body: { padding: 0 } }}>
        <Table<OfferRow>
          rowKey="key"
          columns={columns}
          dataSource={[...signedRows, ...pendingProducts]}
          pagination={false}
          scroll={{ x: 760 }}
        />
      </Card>
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('detail.offers.note')}
      </Typography.Text>
    </Flex>
  );
}
