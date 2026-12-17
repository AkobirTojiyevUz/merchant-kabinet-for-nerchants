import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatDate, LIST_PAGINATION, PageHeader, TABLE_SCROLL } from '@uzcard/ui';
import { Button, Card, Flex, Table, Tabs, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import type { OfferRecord } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { documentQueries, documentUrls, type SignLogEntry } from './api';
import { downloadFile } from '@/shared/api';
import { OfferView } from './OfferView';
import { useOfferSigning } from './useOfferSigning';

const SIGNABLE: OfferRecord['state'][] = ['awaiting', 'overdue'];

function PdfButton({ url, fileName }: { url: string; fileName: string }) {
  return (
    <Button size="small" icon={<FilePdfOutlined />} onClick={() => void downloadFile(url, fileName)}>
      PDF
    </Button>
  );
}

function OffersTable() {
  const { t } = useTranslation(['documents', 'common']);
  const merchantId = useMerchantId();
  const { access } = useSession();
  const [, setParams] = useSearchParams();
  const offers = useQuery(documentQueries.offers(merchantId));
  const signing = useOfferSigning();

  const subtitle = (o: OfferRecord) => {
    // awaiting/overdue are already shown by the pill in the «Статус» column
    if (o.state === 'notConnected') return t('sub.notConnected');
    return o.document === 'platform' ? t('sub.platform') : t('sub.product');
  };

  const columns: TableProps<OfferRecord>['columns'] = [
    {
      title: t('columns.document'),
      key: 'document',
      render: (_, o) => (
        <Flex vertical>
          <Typography.Link onClick={() => setParams({ offer: o.id })} strong>
            {t(`common:offerDocument.${o.document}`)}
          </Typography.Link>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {subtitle(o)}
          </Typography.Text>
        </Flex>
      ),
    },
    { title: t('columns.version'), dataIndex: 'version', responsive: ['lg'] },
    {
      title: t('columns.status'),
      key: 'status',
      render: (_, o) => (
        <Flex vertical gap={4} align="start">
          <StatusBadge group="offer" value={o.state} />
          <span className="muted" style={{ fontSize: 12 }}>
            {o.signedAt
              ? formatDate(o.signedAt, 'dateTime')
              : o.signDeadline
                ? t('until', { date: formatDate(o.signDeadline) })
                : '—'}
          </span>
        </Flex>
      ),
    },
    {
      title: t('columns.number'),
      dataIndex: 'docNumber',
      responsive: ['lg'],
      render: (n: string | null) => <span className="mono">{n ?? '—'}</span>,
    },
    {
      title: t('columns.download'),
      key: 'download',
      align: 'right',
      render: (_, o) => (
        <Flex gap={8} justify="end">
          {access.canSign && SIGNABLE.includes(o.state) && (
            <Button
              type="primary"
              size="small"
              loading={signing.pending}
              onClick={() => setParams({ offer: o.id })}
            >
              {t('viewAndSign')}
            </Button>
          )}
          <PdfButton
            url={o.docNumber ? documentUrls.signed(merchantId, o.docNumber) : documentUrls.offerText(o.id)}
            fileName={`${o.docNumber ?? o.id}.pdf`}
          />
        </Flex>
      ),
    },
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<OfferRecord>
        rowKey="id"
        columns={columns}
        dataSource={offers.data}
        loading={offers.isFetching}
        pagination={false}
        scroll={TABLE_SCROLL}
      />
    </Card>
  );
}

function SignLogTable() {
  const { t } = useTranslation('documents');
  const merchantId = useMerchantId();
  const log = useQuery(documentQueries.signLog(merchantId));

  const columns: TableProps<SignLogEntry>['columns'] = [
    { title: t('log.date'), dataIndex: 'at', render: (at: string) => formatDate(at, 'dateTime'), width: 160 },
    { title: t('log.what'), dataIndex: 'items', render: (items: string[]) => items.join('; ') },
    { title: t('log.signer'), dataIndex: 'signer', width: 180 },
    {
      title: 'PDF',
      key: 'pdf',
      align: 'right',
      width: 90,
      render: (_, e) => (
        <PdfButton url={documentUrls.signLogEntry(merchantId, e.id)} fileName={`sign-${e.id}.pdf`} />
      ),
    },
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<SignLogEntry>
        rowKey="id"
        columns={columns}
        dataSource={log.data}
        loading={log.isFetching}
        pagination={LIST_PAGINATION}
        locale={{ emptyText: t('log.empty') }}
        scroll={{ x: 720 }}
      />
    </Card>
  );
}

export function DocumentsPage() {
  const { t } = useTranslation('documents');
  const [params] = useSearchParams();
  const offerId = params.get('offer');

  if (offerId) {
    return (
      <div className="page">
        <OfferView offerId={offerId} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Tabs
        items={[
          { key: 'offers', label: t('tabs.offers'), children: <OffersTable /> },
          { key: 'log', label: t('tabs.log'), children: <SignLogTable /> },
        ]}
      />
    </div>
  );
}
