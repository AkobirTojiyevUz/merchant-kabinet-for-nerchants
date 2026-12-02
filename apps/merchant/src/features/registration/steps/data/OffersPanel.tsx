import { Button, Card, Checkbox, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OfferDocument } from '@/shared/types/domain';
import { TariffFacts } from '../../components/TariffFacts';
import type { MissingField, Blocker } from '../../lib/readiness';
import styles from '../../registration.module.css';

interface Props {
  offers: OfferDocument[];
  showTariff: boolean;
  blocker: Blocker | null;
  missing: MissingField[];
  submitting: boolean;
  signedBy: string;
  onDecline?: () => void;
}

function OfferItem({ document }: { document: OfferDocument }) {
  const { t } = useTranslation(['registration', 'common']);
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.offer}>
      <Flex justify="space-between" align="center" gap={8}>
        <div>
          <Typography.Text strong>{t(`common:offerDocument.${document}`)}</Typography.Text>
          <div className={styles.hint}>{t(`offers.summary.${document}`)}</div>
        </div>
        <Button type="link" size="small" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t('offers.hide') : t('offers.read')}
        </Button>
      </Flex>
      {open && <div className={styles.offerText}>{t('offers.textPlaceholder')}</div>}
    </div>
  );
}

/** Right column: conditions, the offer package, acceptance and the submit button with the reason it is disabled. */
export function OffersPanel({
  offers,
  showTariff,
  blocker,
  missing,
  submitting,
  signedBy,
  onDecline,
}: Props) {
  const { t } = useTranslation('registration');
  const hint =
    blocker === 'missing'
      ? t('hint.missing', { list: missing.map((m) => t(`missing.${m}`)).join(', ') })
      : blocker && t(`hint.${blocker}`);

  return (
    <Card className={styles.sticky}>
      <Flex vertical gap={12}>
        {showTariff && (
          <>
            <Typography.Title level={5} style={{ margin: 0 }}>
              {t('offers.conditions')}
            </Typography.Title>
            <TariffFacts layout="rows" />
          </>
        )}
        <Typography.Title level={5} style={{ margin: 0 }}>
          {t('offers.title')}
        </Typography.Title>
        {offers.map((document) => (
          <OfferItem key={document} document={document} />
        ))}
        <Form.Item name="accepted" valuePropName="checked" noStyle>
          <Checkbox>{t('offers.accept', { count: offers.length })}</Checkbox>
        </Form.Item>
        <Button type="primary" size="large" htmlType="submit" block disabled={!!blocker} loading={submitting}>
          {submitting ? t('submitBusy') : t('submit')}
        </Button>
        {hint && (
          <span className={styles.hint} role="status">
            {hint}
          </span>
        )}
        <span className={styles.hint}>{t('signedBy', { signer: signedBy })}</span>
        {onDecline && (
          <Button type="link" onClick={onDecline} style={{ alignSelf: 'flex-start', paddingInline: 0 }}>
            {t('decline.open')}
          </Button>
        )}
      </Flex>
    </Card>
  );
}
