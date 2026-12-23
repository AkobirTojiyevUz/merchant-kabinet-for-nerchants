import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { ApiError, describeError, feedback } from '@uzcard/ui';
import { Alert, Button, Divider, Flex, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { useSession } from '@/shared/session/useSession';
import { authApi, type LoginResult } from './api';
import { AuthCard } from './components/AuthCard';
import { DevAccounts } from './components/DevAccounts';
import { EdsLoginButton } from './components/EdsLoginButton';
import { OtpField } from './components/OtpField';
import styles from './Login.module.css';
import { useCompleteSignIn } from './useCompleteSignIn';

type Step = { kind: 'credentials' } | { kind: 'otp'; challengeId: string; maskedPhone: string };

interface Credentials {
  identifier: string;
  password: string;
}

function CredentialsStep({
  onOtp,
  notice,
}: {
  onOtp: (step: Extract<Step, { kind: 'otp' }>) => void;
  notice: string | null;
}) {
  const { t } = useTranslation('auth');
  const completeSignIn = useCompleteSignIn();
  const [form] = Form.useForm<Credentials>();
  const [error, setError] = useState<string | null>(notice);

  const proceed = (result: LoginResult) => {
    if (result.next === 'done') completeSignIn(result.accessToken);
    else onOtp({ kind: 'otp', challengeId: result.challengeId, maskedPhone: result.maskedPhone });
  };

  const login = useMutation({
    mutationFn: ({ identifier: id, password: pwd }: Credentials) => authApi.login(id.trim(), pwd),
    meta: { silent: true },
    onSuccess: proceed,
    // Wrong login, wrong password and the 15-minute pause look the same on purpose.
    onError: (e) => setError(describeError(e)),
  });

  // An empty form is not an error: the cursor goes to the first empty field, without red text.
  const submit = (values: Partial<Credentials>) => {
    const { identifier = '', password = '' } = values;
    if (!identifier.trim()) return form.focusField('identifier');
    if (!password) return form.focusField('password');
    setError(null);
    login.mutate({ identifier, password });
  };

  return (
    <Form<Credentials> form={form} layout="vertical" requiredMark={false} onFinish={submit}>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Form.Item name="identifier" label={t('login.identifier')}>
        <Input
          prefix={<UserOutlined className={styles.fieldIcon} />}
          placeholder={t('login.identifierPlaceholder')}
          autoComplete="username"
          autoFocus
        />
      </Form.Item>
      <Form.Item name="password" label={t('login.password')}>
        <Input.Password
          prefix={<LockOutlined className={styles.fieldIcon} />}
          placeholder={t('login.passwordPlaceholder')}
          autoComplete="current-password"
        />
      </Form.Item>
      {/* Always enabled: Chrome hides an autofilled password from the page until the first click. */}
      <Button type="primary" htmlType="submit" block loading={login.isPending}>
        {t('login.submit')}
      </Button>
      <Divider plain style={{ margin: '16px 0' }}>
        {t('login.or')}
      </Divider>
      <EdsLoginButton
        onResult={(result) => {
          setError(null);
          proceed(result);
        }}
        onError={setError}
      />
      <DevAccounts
        disabled={login.isPending}
        onPick={(account) => {
          form.setFieldsValue({ identifier: account.login, password: account.password });
          setError(null);
          login.mutate({ identifier: account.login, password: account.password });
        }}
      />
      <Flex vertical gap={8} style={{ marginTop: 16 }}>
        <Link to="/login/reset">{t('login.forgot')}</Link>
        <Link to="/invite">{t('login.invite')}</Link>
      </Flex>
      <Typography.Paragraph type="secondary" style={{ margin: '16px 0 0', fontSize: 13 }}>
        {t('login.hint')}
      </Typography.Paragraph>
    </Form>
  );
}

function OtpStep({
  step,
  onBack,
}: {
  step: Extract<Step, { kind: 'otp' }>;
  onBack: (notice?: string) => void;
}) {
  const { t } = useTranslation('auth');
  const completeSignIn = useCompleteSignIn();
  const [error, setError] = useState<string | null>(null);
  // A resent code comes with its own challenge; the old one stops working.
  const [challenge, setChallenge] = useState(step);

  const verify = useMutation({
    mutationFn: (code: string) => authApi.verifyOtp(challenge.challengeId, code),
    meta: { silent: true },
    onSuccess: ({ accessToken }) => completeSignIn(accessToken),
    onError: (e) => {
      if (e instanceof ApiError && e.is('AUTH_CHALLENGE_EXPIRED')) onBack(describeError(e));
      else setError(describeError(e));
    },
  });

  const resend = () =>
    authApi
      .resendOtp(challenge.challengeId)
      .then((next) => {
        setChallenge({ kind: 'otp', ...next });
        feedback.success(t('otp.resent'));
      })
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.is('AUTH_CHALLENGE_EXPIRED')) onBack(describeError(e));
        else feedback.error(describeError(e));
      });

  return (
    <Form<{ code: string }>
      layout="vertical"
      requiredMark={false}
      onFinish={({ code }) => {
        setError(null);
        verify.mutate(code);
      }}
    >
      <Alert
        type="info"
        showIcon
        title={t('otp.title')}
        description={t('otp.body', { phone: challenge.maskedPhone })}
        style={{ marginBottom: 16 }}
      />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <OtpField autoSubmit onResend={resend} />
      <Flex gap={8} style={{ marginTop: 16 }}>
        <Button onClick={() => onBack()}>{t('otp.back')}</Button>
        <Button type="primary" htmlType="submit" loading={verify.isPending} style={{ flex: 1 }}>
          {t('otp.submit')}
        </Button>
      </Flex>
    </Form>
  );
}

export function LoginPage() {
  const { t } = useTranslation('auth');
  const { status } = useSession();
  const [step, setStep] = useState<Step>({ kind: 'credentials' });
  const [notice, setNotice] = useState<string | null>(null);

  if (status === 'authenticated') return <Navigate to="/cabinet" replace />;

  return (
    <AuthCard
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={
        <>
          {t('login.noCabinet')} <Link to="/register">{t('login.register')}</Link>
        </>
      }
    >
      {step.kind === 'credentials' ? (
        <CredentialsStep
          key={notice ?? 'initial'}
          notice={notice}
          onOtp={(next) => {
            feedback.info(t('otp.sent', { phone: next.maskedPhone }));
            setNotice(null);
            setStep(next);
          }}
        />
      ) : (
        <OtpStep
          step={step}
          onBack={(message) => {
            setNotice(message ?? null);
            setStep({ kind: 'credentials' });
          }}
        />
      )}
    </AuthCard>
  );
}
