import { CheckCircleFilled } from '@ant-design/icons';
import { Button, Card, Checkbox, Flex, Form, Progress, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaxIdType } from '@/shared/taxId';
import type { FormField, RequiredField } from '../../lib/readiness';
import { goToField, type FieldErrors } from '../../lib/useFieldErrors';
import styles from '../../registration.module.css';

interface Props {
  /** Every required field of this form, in page order. */
  fields: readonly FormField[];
  missing: RequiredField[];
  errors: FieldErrors;
  /** Whose fields they are: an organisation's or a sole proprietor's. */
  context: TaxIdType;
  submitting: boolean;
  /** Who signs the application; absent when it is already signed. */
  signedBy?: string;
  onDecline?: () => void;
}

/** What is filled in and what is not; a line leads to its field. */
function FieldsProgress({ fields, missing, errors, context }: Omit<Props, 'submitting'>) {
  const { t } = useTranslation('registration');
  const done = fields.filter((f) => !missing.includes(f)).length;

  return (
    <div>
      <Flex justify="space-between" align="baseline" gap={8}>
        <Typography.Title level={5} style={{ margin: 0 }}>
          {t('panel.title')}
        </Typography.Title>
        <span className={styles.hint}>{t('panel.count', { done, total: fields.length })}</span>
      </Flex>
      <Progress
        percent={Math.round((done / fields.length) * 100)}
        showInfo={false}
        size="small"
        aria-label={t('panel.title')}
      />
      <ul className={styles.fieldList}>
        {fields.map((field) => {
          const left = missing.includes(field);
          const wrong = !!errors.errorOf(field);
          return (
            <li key={field}>
              <button
                type="button"
                className={`${styles.fieldLink} ${wrong ? styles.fieldWrong : ''}`}
                onClick={() => goToField(field)}
              >
                {left ? <span className={styles.fieldDot} /> : <CheckCircleFilled className={styles.ok} />}
                <span>
                  {field === 'name' ? t('panel.field.name', { context }) : t(`panel.field.${field}`)}
                </span>
                {left && <span className={styles.fieldState}>{t('panel.empty')}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Right column: what is left to fill in, the platform offer and the submit button. The button always
 * works: with something missing it marks those fields and leads to the first one.
 * Product offers are not part of registration — they are signed when a product is first connected.
 */
export function OffersPanel({ submitting, signedBy, onDecline, ...progress }: Props) {
  const { t } = useTranslation(['registration', 'common']);
  const [open, setOpen] = useState(false);
  const left = progress.missing.filter((f) => f !== 'accepted').length;
  const offerError = progress.errors.errorOf('accepted');

  return (
    <Card className={styles.sticky}>
      <Flex vertical gap={16}>
        <FieldsProgress {...progress} />

        <Flex vertical gap={12} className={styles.panelPart}>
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
          <div data-field="accepted">
            <Form.Item name="accepted" valuePropName="checked" noStyle>
              <Checkbox>{t('offers.accept')}</Checkbox>
            </Form.Item>
            {offerError && (
              <Typography.Text type="danger" className={styles.offerError}>
                {offerError}
              </Typography.Text>
            )}
          </div>
        </Flex>

        <Flex vertical gap={8}>
          <Button type="primary" size="large" htmlType="submit" block loading={submitting}>
            {submitting ? t('submitBusy') : t('submit')}
          </Button>
          {left > 0 && (
            <span className={styles.panelNote} role="status">
              {t('hint.left', { count: left })}
            </span>
          )}
          {signedBy && <span className={styles.panelNote}>{t('signedBy', { signer: signedBy })}</span>}
          {onDecline && (
            <Button type="link" block onClick={onDecline}>
              {t('decline.open')}
            </Button>
          )}
        </Flex>
      </Flex>
    </Card>
  );
}
