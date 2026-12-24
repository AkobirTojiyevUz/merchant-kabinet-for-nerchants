import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Caption, CellText, DataTable, formatDate, PageHeader } from '@uzcard/ui';
import { Button, Flex, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { downloadFile } from '@/shared/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { isSignable, type OfferRecord } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { documentQueries, documentUrls, type SignLogEntry } from './api';
import { OfferView } from './OfferView';
import { useCanSignOffer } from './useCanSignOffer';
import { useOfferSigning } from './useOfferSigning';

function PdfButton({ url, fileName }: { url: string; fileName: string }) {
  return (
    <Button size="small" icon={<FilePdfOutlined />} onClick={() => void downloadFile(url, fileName)}>
      PDF
    </Button>
  );
}

/** Stops a click on a button inside a row from also opening the row. */
const stop = (e: React.MouseEvent) => e.stopPropagation();

function OffersTable() {
  const { t } = useTranslation(['documents', 'common']);
  const merchantId = useMerchantId();
  const { access } = useSession();
  const [, setParams] = useSearchParams();
  const offers = useQuery(documentQueries.offers(merchantId));
  const signing = useOfferSigning();
  const canSignOffer = useCanSignOffer();
  const open = (o: OfferRecord) => setParams({ offer: o.id });

  const subtitle = (o: OfferRecord) => {
    // awaiting/overdue are already shown by the pill in the «Статус» column
    if (o.state === 'notConnected') return t('sub.notConnected');
    return o.document === 'platform' ? t('sub.platform') : t('sub.product');
  };

  const status = (o: OfferRecord) => (
    <Flex vertical gap={4} align="start">
      <StatusBadge group="offer" value={o.state} />
      <Caption>
        {o.signedAt
          ? formatDate(o.signedAt, 'dateTime')
          : o.signDeadline && isSignable(o)
            ? t('until', { date: formatDate(o.signDeadline) })
            : '—'}
      </Caption>
    </Flex>
  );

  const actions = (o: OfferRecord) => (
    <Flex gap={8} justify="end" wrap onClick={stop}>
      {access.canSign && isSignable(o) && canSignOffer(o) && (
        <Button type="primary" size="small" loading={signing.pending} onClick={() => open(o)}>
          {t('viewAndSign')}
        </Button>
      )}
      <PdfButton
        url={o.docNumber ? documentUrls.signed(merchantId, o.docNumber) : documentUrls.offerText(o.id)}
        fileName={`${o.docNumber ?? o.id}.pdf`}
      />
    </Flex>
  );

  // the sticky header fixes the table layout: every column but the document has a planned width
  const columns: TableProps<OfferRecord>['columns'] = [
    {
      title: t('columns.document'),
      key: 'document',
      render: (_, o) => (
        <CellText
          primary={
            <Typography.Link
              strong
              onClick={(e) => {
                stop(e);
                open(o);
              }}
            >
              {t(`common:offerDocument.${o.document}`)}
            </Typography.Link>
          }
          secondary={subtitle(o)}
        />
      ),
    },
    { title: t('columns.version'), align: 'center', dataIndex: 'version', responsive: ['lg'], width: 110 },
    { title: t('columns.status'), align: 'center', key: 'status', width: 210, render: (_, o) => status(o) },
    {
      title: t('columns.number'),
      align: 'center' as const,
      dataIndex: 'docNumber',
      responsive: ['lg'],
      width: 170,
      render: (n: string | null) => <span className="mono">{n ?? '—'}</span>,
    },
    {
      title: t('columns.download'),
      key: 'download',
      align: 'center',
      width: 250,
      render: (_, o) => actions(o),
    },
  ];

  return (
    <DataTable<OfferRecord>
      rowKey="id"
      columns={columns}
      rows={offers.data}
      loading={offers.isFetching && !offers.data}
      pagination={false}
      onRowClick={open}
      renderMobile={(o) => (
        <Flex vertical gap={10}>
          <CellText strong primary={t(`common:offerDocument.${o.document}`)} secondary={subtitle(o)} />
          {status(o)}
          {actions(o)}
        </Flex>
      )}
    />
  );
}

function SignLogTable() {
  const { t } = useTranslation('documents');
  const merchantId = useMerchantId();
  const log = useQuery(documentQueries.signLog(merchantId));

  const pdf = (e: SignLogEntry) => (
    <PdfButton url={documentUrls.signLogEntry(merchantId, e.id)} fileName={`sign-${e.id}.pdf`} />
  );

  const columns: TableProps<SignLogEntry>['columns'] = [
    {
      title: t('log.date'),
      align: 'center',
      dataIndex: 'at',
      render: (at: string) => formatDate(at, 'dateTime'),
      width: 170,
    },
    { title: t('log.what'), dataIndex: 'items', render: (items: string[]) => items.join('; ') },
    { title: t('log.signer'), dataIndex: 'signer', width: 200 },
    { title: 'PDF', key: 'pdf', align: 'center', width: 100, render: (_, e) => pdf(e) },
  ];

  return (
    <DataTable<SignLogEntry>
      rowKey="id"
      columns={columns}
      rows={log.data}
      loading={log.isFetching && !log.data}
      empty={t('log.empty')}
      renderMobile={(e) => (
        <Flex justify="space-between" align="start" gap={8}>
          <CellText
            primary={e.items.join('; ')}
            secondary={`${formatDate(e.at, 'dateTime')} · ${e.signer}`}
          />
          {pdf(e)}
        </Flex>
      )}
    />
  );
}

export function OffersPage() {
  const { t } = useTranslation('documents');
  const [params] = useSearchParams();
  const offerId = params.get('offer');

  return (
    <div className="page">
      {offerId ? (
        <OfferView offerId={offerId} />
      ) : (
        <>
          <PageHeader title={t('pages.offers.title')} description={t('pages.offers.description')} />
          <OffersTable />
        </>
      )}
    </div>
  );
}

export function SignLogPage() {
  const { t } = useTranslation('documents');
  return (
    <div className="page">
      <PageHeader title={t('pages.log.title')} description={t('pages.log.description')} />
      <SignLogTable />
    </div>
  );
}
