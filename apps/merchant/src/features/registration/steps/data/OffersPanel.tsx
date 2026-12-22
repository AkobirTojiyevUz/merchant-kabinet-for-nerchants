import { Button, Card, Checkbox, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaxIdType } from '@/shared/taxId';
import type { MissingField, Blocker } from '../../lib/readiness';
import { useMissingText } from '../../lib/useMissingText';
import styles from '../../registration.module.css';

interface Props {
  blocker: Blocker | null;
  missing: MissingField[];
  /** Whose fields are missing: an organisation's or a sole proprietor's. */
  context: TaxIdType;
  submitting: boolean;
  /** Who signs the application; absent when it is already signed. */
  signedBy?: string;
  onDecline?: () => void;
}

/**
 * Right column: the platform offer, acceptance and the submit button with the reason it is disabled.
 * Product offers are not part of registration — they are signed when a product is first connected.
 */
export function OffersPanel({ blocker, missing, context, submitting, signedBy, onDecline }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const missingText = useMissingText(context);
  const [open, setOpen] = useState(false);
  const hint =
    blocker === 'missing'
      ? t('hint.missing', { list: missingText(missing) })
      : blocker && t(`hint.${blocker}`);

  return (
    <Card className={styles.sticky}>
      <Flex vertical gap={12}>
        <Typography.Title level={5} style={{ margin: 0 }}>
          {t('offers.title')}
        </Typography.Title>
        <div className={styles.offer}>
          <Flex justify="space-between" align="center" gap={8}>
            <div>
              <Typography.Text strong>{t('common:offerDocument.platform')}</Typography.Text>
              <div className={styles.hint}>{t('offers.summary')}</div>
            </div>
            <Button type="link" size="small" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? t('offers.hide') : t('offers.read')}
            </Button>
          </Flex>
          {open && <div className={styles.offerText}>{t('offers.textPlaceholder')}</div>}
        </div>
        <Form.Item name="accepted" valuePropName="checked" noStyle>
          <Checkbox>{t('offers.accept')}</Checkbox>
        </Form.Item>
        <Button type="primary" size="large" htmlType="submit" block disabled={!!blocker} loading={submitting}>
          {submitting ? t('submitBusy') : t('submit')}
        </Button>
        {hint && (
          <span className={styles.hint} role="status">
            {hint}
          </span>
        )}
        {signedBy && <span className={styles.hint}>{t('signedBy', { signer: signedBy })}</span>}
        {onDecline && (
          <Button type="link" onClick={onDecline} style={{ alignSelf: 'flex-start' }}>
            {t('decline.open')}
          </Button>
        )}
      </Flex>
    </Card>
  );
}
