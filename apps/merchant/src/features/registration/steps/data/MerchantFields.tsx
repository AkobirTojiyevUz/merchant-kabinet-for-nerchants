import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { feedback, initials, PasswordChecklist } from '@uzcard/ui';
import { Button, Divider, Flex, Form, Input, Typography, Upload } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CategorySelect } from '@/shared/categories/CategorySelect';
import { EMAIL_PATTERN, LOGIN_PATTERN } from '../../lib/names';
import type { RegistrationForm, RegistrationSession } from '../../types';
import styles from '../../registration.module.css';
import { PhoneVerification } from './PhoneVerification';

const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
const LOGO_MAX_MB = 2;

type Feedback = { status?: 'error' | 'success' | 'validating'; help: ReactNode };

interface Props {
  session: RegistrationSession;
  name: { available: boolean | undefined; checking: boolean };
  login: { available: boolean | undefined; checking: boolean };
  phoneVerified: boolean;
  onPhoneVerified: () => void;
  logo: File | undefined;
  onLogo: (file: File | undefined) => void;
}

function useNameFeedback(value: string, check: Props['name']): Feedback {
  const { t } = useTranslation('registration');
  const name = value.trim();
  if (!name) return { help: t('data.name.empty') };
  if (name.length < 2) return { status: 'error', help: t('data.name.short') };
  if (check.checking) return { status: 'validating', help: t('data.checking') };
  if (check.available === false) return { status: 'error', help: t('data.name.taken', { name }) };
  return { status: 'success', help: t('data.name.free') };
}

/** The brand starts as the company name; the hint nudges to change it only when buyers know another name. */
function useBrandFeedback(brand: string, name: string): Feedback {
  const { t } = useTranslation('registration');
  if (!brand.trim()) return { status: 'error', help: t('data.brand.empty') };
  return { help: brand.trim() === name.trim() ? t('data.brand.same') : t('data.brand.own') };
}

function useLoginFeedback(value: string, check: Props['login']): Feedback {
  const { t } = useTranslation('registration');
  if (!value) return { help: t('data.login.rule') };
  if (!LOGIN_PATTERN.test(value)) return { status: 'error', help: t('data.login.rule') };
  if (check.checking) return { status: 'validating', help: t('data.checking') };
  if (check.available === false) return { status: 'error', help: t('data.login.taken', { login: value }) };
  return { status: 'success', help: t('data.login.free') };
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

  return (
    <Form.Item
      label={t('data.logo.label')}
      extra={
        logo
          ? t('data.logo.uploaded', { file: logo.name })
          : preparedLabel
            ? t('data.logo.prepared')
            : t('data.logo.hint')
      }
    >
      <Flex align="center" gap={12}>
        <span className={styles.logo} aria-hidden>
          {preparedLabel ?? initials(brand || '—')}
        </span>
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

/**
 * «Данные мерчанта и руководителя» — company name, brand, line of business,
 * phone with SMS, e-mail, login/password, logo.
 */
export function MerchantFields({
  session,
  name,
  login,
  phoneVerified,
  onPhoneVerified,
  logo,
  onLogo,
}: Props) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const nameFeedback = useNameFeedback(values.name ?? '', name);
  const brandFeedback = useBrandFeedback(values.brand ?? '', values.name ?? '');
  const loginFeedback = useLoginFeedback(values.login ?? '', login);

  return (
    <>
      <Form.Item
        name="name"
        label={t('data.name.label')}
        validateStatus={nameFeedback.status}
        help={nameFeedback.help}
        hasFeedback={!!nameFeedback.status}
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
        validateStatus={brandFeedback.status}
        help={brandFeedback.help}
      >
        <Input maxLength={60} />
      </Form.Item>

      <Form.Item name="category" label={t('data.category.label')}>
        <CategorySelect
          suggestedNote={
            values.category && values.category === session.prefill.category
              ? t('data.category.suggested')
              : undefined
          }
        />
      </Form.Item>

      <PhoneVerification sessionId={session.id} verified={phoneVerified} onVerified={onPhoneVerified} />

      <Form.Item
        name="email"
        label={t('data.email')}
        extra={t('data.emailHint')}
        rules={[{ pattern: EMAIL_PATTERN, message: t('ui:form.emailInvalid') }]}
        validateTrigger="onBlur"
      >
        <Input type="email" placeholder="name@company.uz" autoComplete="email" />
      </Form.Item>

      <Divider style={{ margin: '8px 0 16px' }} />
      <Typography.Paragraph type="secondary">{t('data.credentialsIntro')}</Typography.Paragraph>

      <Form.Item
        name="login"
        label={t('data.login.label')}
        validateStatus={loginFeedback.status}
        help={loginFeedback.help}
        hasFeedback={!!loginFeedback.status}
      >
        <Input
          autoComplete="username"
          onChange={(e) => form.setFieldValue('login', e.target.value.toLowerCase())}
        />
      </Form.Item>
      <Flex gap={12} wrap>
        <Form.Item name="password" label={t('data.password')} style={{ flex: '1 1 220px' }}>
          <Input.Password placeholder={t('ui:password.minLength')} autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="confirm" label={t('data.confirm')} style={{ flex: '1 1 220px' }}>
          <Input.Password placeholder={t('data.confirmPlaceholder')} autoComplete="new-password" />
        </Form.Item>
      </Flex>
      <div style={{ marginBottom: 16 }}>
        <PasswordChecklist
          password={values.password ?? ''}
          confirm={values.confirm ?? ''}
          extra={[
            {
              key: 'login',
              label: t('data.login.check'),
              done: LOGIN_PATTERN.test(values.login ?? '') && login.available === true,
            },
          ]}
        />
      </div>

      <LogoField preparedLabel={session.prefill.logoLabel} value={logo} onChange={onLogo} />
    </>
  );
}
