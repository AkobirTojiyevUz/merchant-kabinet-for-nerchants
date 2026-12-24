import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Caption, formatDate, PageHeader, QueryState } from '@uzcard/ui';
import { Alert, Button, Card, Col, Descriptions, Flex, Row, Typography } from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import { useCanSignOffer } from './useCanSignOffer';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { isSignable, type OfferRecord } from '@/shared/types/entities';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { documentQueries, documentUrls } from './api';
import { downloadFile } from '@/shared/api';
import { useOfferSigning } from './useOfferSigning';

function OfferDetails({ offer }: { offer: OfferRecord }) {
  const { t } = useTranslation(['documents', 'common', 'products']);
  const { access, membership } = useSession();
  const signing = useOfferSigning();
  const navigate = useNavigate();
  const list = cabinetPath('offers');
  const signable = isSignable(offer);
  const canSignOffer = useCanSignOffer();
  const deadline = formatDate(offer.signDeadline);
  const deadlineLine =
    offer.state === 'signed'
      ? t('view.signedOn', { date: formatDate(offer.signedAt) })
      : offer.state === 'overdue'
        ? t('view.overdue', { date: deadline })
        : offer.signDeadline
          ? t('view.deadline', {
              date: deadline,
              days: Math.max(0, dayjs(offer.signDeadline).diff(dayjs(), 'day')),
            })
          : t('view.awaiting');

  return (
    <>
      <PageHeader
        back={{ to: list, label: t('pages.offers.title') }}
        title={t('view.title', {
          document: t(`common:offerDocument.${offer.document}`),
          version: offer.version,
        })}
        meta={<StatusBadge group="offer" value={offer.state} />}
        description={deadlineLine}
      />
      <Row gutter={[16, 16]} align="top">
        <Col xs={24} xl={16}>
          <Flex vertical gap={16}>
            <Card title={t('view.changes')}>
              {offer.changes.length ? (
                <Flex vertical gap={10}>
                  {offer.changes.map((c) => (
                    <Alert
                      key={c.clause}
                      type="warning"
                      title={t('view.clause', { clause: c.clause, title: c.title })}
                      description={c.text}
                    />
                  ))}
                </Flex>
              ) : (
                <Typography.Text type="secondary">{t('view.noChanges')}</Typography.Text>
              )}
              <Typography.Paragraph style={{ marginTop: 16, marginBottom: 0 }}>
                {t('view.rate')} <b>{t('view.rateUnchanged')}</b>
              </Typography.Paragraph>
            </Card>
            <Card
              title={t('view.text')}
              extra={
                <Button
                  size="small"
                  icon={<FilePdfOutlined />}
                  onClick={() =>
                    void downloadFile(
                      documentUrls.offerText(offer.id),
                      `offer-${offer.document}-${offer.version}.pdf`,
                    )
                  }
                >
                  {t('view.pdf')}
                </Button>
              }
            >
              <Typography.Paragraph type="secondary">{t('view.textHint')}</Typography.Paragraph>
            </Card>
          </Flex>
        </Col>
        <Col xs={24} xl={8}>
          <Card>
            <Descriptions
              column={1}
              size="small"
              items={[
                { key: 'from', label: t('view.effective'), children: formatDate(offer.effectiveFrom) },
                { key: 'until', label: t('view.signUntil'), children: formatDate(offer.signDeadline) },
                { key: 'payout', label: t('view.payout'), children: t('view.payoutValue') },
                { key: 'number', label: t('columns.number'), children: offer.docNumber ?? '—' },
              ]}
            />
            {signable &&
              (!canSignOffer(offer) ? (
                <Alert
                  type="warning"
                  showIcon
                  title={t('products:unavailable.category')}
                  style={{ marginTop: 16 }}
                />
              ) : access.canSign ? (
                <Flex vertical gap={8} style={{ marginTop: 16 }}>
                  <Typography.Text type="secondary">
                    {t('view.acceptNote', { version: offer.version })}
                  </Typography.Text>
                  <Button
                    type="primary"
                    block
                    loading={signing.pending}
                    onClick={() => signing.start(offer, () => void navigate(list))}
                  >
                    {t('view.sign')}
                  </Button>
                  <Caption>{t('view.signerNote', { entity: membership?.legalName ?? '' })}</Caption>
                </Flex>
              ) : (
                <Alert type="info" title={t('view.ownerOnly')} style={{ marginTop: 16 }} />
              ))}
          </Card>
        </Col>
      </Row>
    </>
  );
}

export function OfferView({ offerId }: { offerId: string }) {
  const merchantId = useMerchantId();
  const query = useQuery(documentQueries.offer(merchantId, offerId));
  return <QueryState query={query}>{(offer) => <OfferDetails offer={offer} />}</QueryState>;
}
