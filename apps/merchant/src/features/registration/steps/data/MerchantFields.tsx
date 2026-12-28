import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { feedback, initials } from '@uzcard/ui';
import { Button, Flex, Form, Input, Upload } from 'antd';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { taxIdTypeOf, type TaxIdType } from '@/shared/taxId';
import { CategorySelect } from '@/shared/categories/CategorySelect';
import type { Availability } from '../../lib/readiness';
import type { FieldErrors } from '../../lib/useFieldErrors';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { PhoneVerification } from './PhoneVerification';

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
const LOGO_MAX_MB = 2;

type Feedback = { status?: 'error' | 'success' | 'validating'; help: ReactNode };

function useNameFeedback(value: string, check: Availability, error: string | undefined): Feedback {
  const { t } = useTranslation('registration');
  const name = value.trim();
  if (!name) return { status: error ? 'error' : undefined, help: error };
  if (name.length < 2) return { status: 'error', help: t('data.name.short') };
  if (check.checking) return { status: 'validating', help: t('data.checking') };
  if (check.available === false) return { status: 'error', help: t('data.name.taken', { name }) };
  if (check.available === undefined) return { help: undefined };
  return { status: 'success', help: t('data.name.free') };
}

/** The brand starts as the company name; the hint nudges to change it only when buyers know another name. */
function useBrandFeedback(
  brand: string,
  name: string,
  context: TaxIdType,
  error: string | undefined,
): Feedback {
  const { t } = useTranslation('registration');
  if (error) return { status: 'error', help: error };
  return { help: brand.trim() === name.trim() ? t('data.brand.same', { context }) : t('data.brand.own') };
}

interface LogoProps {
  preparedLabel: string | null;
  value: File | undefined;
  onChange: (file: File | undefined) => void;
}

function LogoField({ preparedLabel, value: logo, onChange }: LogoProps) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const brand = Form.useWatch('brand', form) ?? '';
  const preview = useMemo(() => logo && URL.createObjectURL(logo), [logo]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  return (
    <Form.Item
      label={
        <span>
          {t('data.logo.label')} <span className="muted">({t('data.optional')})</span>
        </span>
      }
      style={{ marginBottom: 0 }}
      extra={
        logo
          ? t('data.logo.uploaded', { file: logo.name })
          : preparedLabel
            ? t('data.logo.prepared')
            : t('data.logo.hint')
      }
    >
      <Flex align="center" gap={12}>
        {preview ? (
          <img className={`${styles.logo} ${styles.logoImage}`} src={preview} alt={t('data.logo.label')} />
        ) : (
          <span className={styles.logo} aria-hidden>
            {preparedLabel ?? initials(brand || '—')}
          </span>
        )}
        <Upload
          accept={LOGO_TYPES.join(',')}
          showUploadList={false}
          beforeUpload={(file) => {
            if (!LOGO_TYPES.includes(file.type)) feedback.error(t('data.logo.wrongType'));
            else if (file.size > LOGO_MAX_MB * 1024 * 1024) feedback.error(t('data.logo.tooBig'));
            else onChange(file);
            return false;
          }}
        >
          <Button icon={<UploadOutlined />}>
            {logo || preparedLabel ? t('ui:actions.replace') : t('ui:actions.upload')}
          </Button>
        </Upload>
        {logo && (
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            aria-label={t('ui:actions.delete')}
            onClick={() => onChange(undefined)}
          />
        )}
      </Flex>
    </Form.Item>
  );
}

interface CompanyProps {
  session: RegistrationSession;
  name: Availability;
  errors: FieldErrors;
  logo: File | undefined;
  onLogo: (file: File | undefined) => void;
}

/** Company name, brand, line of business and the logo: what buyers will see. */
export function CompanyFields({ session, name, errors, logo, onLogo }: CompanyProps) {
  const { t } = useTranslation('registration');
  const form = Form.useFormInstance<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const nameFeedback = useNameFeedback(values.name ?? '', name, errors.errorOf('name'));
  const brandFeedback = useBrandFeedback(
    values.brand ?? '',
    values.name ?? '',
    context,
    errors.errorOf('brand'),
  );
  const categoryError = errors.errorOf('category');

  return (
    <>
      <Form.Item
        name="name"
        label={t('data.name.label', { context })}
        required
        validateStatus={nameFeedback.status}
        help={nameFeedback.help}
        // always on: turning it on later would replace the input and drop the cursor
        hasFeedback
        data-field="name"
      >
        <Input
          maxLength={60}
          autoComplete="organization"
          onChange={(e) => {
            // the brand follows the company name until the merchant types their own
            if (!form.isFieldTouched('brand')) form.setFieldValue('brand', e.target.value);
          }}
        />
      </Form.Item>

      <Form.Item
        name="brand"
        label={t('data.brand.label')}
        required
        validateStatus={brandFeedback.status}
        help={brandFeedback.help}
        data-field="brand"
      >
        <Input maxLength={60} />
      </Form.Item>

      <Form.Item
        name="category"
        label={t('data.category.label')}
        required
        validateStatus={categoryError && 'error'}
        help={categoryError}
        data-field="category"
      >
        <CategorySelect
          suggestedNote={
            values.category && values.category === session.prefill.category
              ? t('data.category.suggested')
              : undefined
          }
        />
      </Form.Item>

      <LogoField preparedLabel={session.prefill.logoLabel} value={logo} onChange={onLogo} />
    </>
  );
}

interface ContactProps {
  session: RegistrationSession;
  phoneVerified: boolean;
  onPhoneVerified: () => void;
  errors: FieldErrors;
}

/** Phone confirmed by SMS and the e-mail for documents. */
export function ContactFields({ session, phoneVerified, onPhoneVerified, errors }: ContactProps) {
  const { t } = useTranslation('registration');
  const context = taxIdTypeOf(session.taxIdType, session.inn);
  const emailError = errors.errorOf('email');

  return (
    <>
      <PhoneVerification
        sessionId={session.id}
        context={context}
        verified={phoneVerified}
        onVerified={onPhoneVerified}
        errors={errors}
      />
      <Form.Item
        name="email"
        label={t('data.email', { context })}
        required
        validateStatus={emailError && 'error'}
        help={emailError ?? t('data.emailHint')}
        style={{ marginBottom: 0 }}
        data-field="email"
      >
        <Input
          type="email"
          placeholder="name@company.uz"
          autoComplete="email"
          onBlur={() => errors.leave('email')}
        />
      </Form.Item>
    </>
  );
}
