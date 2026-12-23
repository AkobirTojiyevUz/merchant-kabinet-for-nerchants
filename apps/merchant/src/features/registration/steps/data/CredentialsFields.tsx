import { PasswordChecklist } from '@uzcard/ui';
import { Form, Input } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LOGIN_PATTERN } from '../../lib/names';
import type { Availability } from '../../lib/readiness';
import type { FieldErrors } from '../../lib/useFieldErrors';
import type { RegistrationForm } from '../../types';
import styles from '../../registration.module.css';

type Feedback = { status?: 'error' | 'success' | 'validating'; help: ReactNode };

function useLoginFeedback(value: string, check: Availability, error: string | undefined): Feedback {
  const { t } = useTranslation('registration');
  if (!value) return { status: error ? 'error' : undefined, help: error ?? t('data.login.rule') };
  if (!LOGIN_PATTERN.test(value)) return { status: 'error', help: t('data.login.rule') };
  if (check.checking) return { status: 'validating', help: t('data.checking') };
  if (check.available === false) return { status: 'error', help: t('data.login.taken', { login: value }) };
  if (check.available === undefined) return { help: t('data.login.rule') };
  return { status: 'success', help: t('data.login.free') };
}

/** Cabinet login and password of the new owner, with the live checklist. */
export function CredentialsFields({ login, errors }: { login: Availability; errors: FieldErrors }) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const loginFeedback = useLoginFeedback(values.login ?? '', login, errors.errorOf('login'));
  const passwordError = errors.errorOf('password');
  const confirmError = errors.errorOf('confirm');

  return (
    <>
      <Form.Item
        name="login"
        label={t('data.login.label')}
        required
        validateStatus={loginFeedback.status}
        help={loginFeedback.help}
        // always on: turning it on later would replace the input and drop the cursor
        hasFeedback
        data-field="login"
      >
        <Input
          autoComplete="username"
          onChange={(e) => form.setFieldValue('login', e.target.value.toLowerCase())}
        />
      </Form.Item>
      <div className={styles.pair}>
        <Form.Item
          name="password"
          label={t('data.password')}
          required
          validateStatus={passwordError && 'error'}
          help={passwordError}
          data-field="password"
        >
          <Input.Password
            placeholder={t('ui:password.minLength')}
            autoComplete="new-password"
            onBlur={() => errors.leave('password')}
          />
        </Form.Item>
        <Form.Item
          name="confirm"
          label={t('data.confirm')}
          required
          validateStatus={confirmError && 'error'}
          help={confirmError}
          data-field="confirm"
        >
          <Input.Password
            placeholder={t('data.confirmPlaceholder')}
            autoComplete="new-password"
            onBlur={() => errors.leave('confirm')}
          />
        </Form.Item>
      </div>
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
    </>
  );
}
