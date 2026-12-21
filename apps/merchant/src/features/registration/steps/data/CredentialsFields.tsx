import { PasswordChecklist } from '@uzcard/ui';
import { Flex, Form, Input } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LOGIN_PATTERN } from '../../lib/names';
import type { RegistrationForm } from '../../types';

type Feedback = { status?: 'error' | 'success' | 'validating'; help: ReactNode };

export interface LoginCheck {
  available: boolean | undefined;
  checking: boolean;
}

function useLoginFeedback(value: string, check: LoginCheck): Feedback {
  const { t } = useTranslation('registration');
  if (!value) return { help: t('data.login.rule') };
  if (!LOGIN_PATTERN.test(value)) return { status: 'error', help: t('data.login.rule') };
  if (check.checking) return { status: 'validating', help: t('data.checking') };
  if (check.available === false) return { status: 'error', help: t('data.login.taken', { login: value }) };
  return { status: 'success', help: t('data.login.free') };
}

/** Cabinet login and password of the new owner, with the live checklist. */
export function CredentialsFields({ login }: { login: LoginCheck }) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const values = Form.useWatch([], form) ?? ({} as Partial<RegistrationForm>);
  const loginFeedback = useLoginFeedback(values.login ?? '', login);

  return (
    <>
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
    </>
  );
}
