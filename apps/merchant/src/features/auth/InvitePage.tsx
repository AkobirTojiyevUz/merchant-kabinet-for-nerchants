import { useMutation, useQuery } from '@tanstack/react-query';
import { ApiError, describeError, formatDate, QueryState } from '@uzcard/ui';
import { Alert, Button, Descriptions, Form, Input, Result, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { authApi, LOGIN_PATTERN, type InviteInfo } from './api';
import { AuthCard } from './components/AuthCard';
import { PasswordFields } from './components/PasswordFields';
import { passwordReady } from './components/passwordReady';
import { useCompleteSignIn } from './useCompleteSignIn';

interface AcceptValues {
  login: string;
  password: string;
  confirm: string;
}

function InviteForm({ token, invite }: { token: string; invite: InviteInfo }) {
  const { t } = useTranslation(['auth', 'common', 'ui']);
  const completeSignIn = useCompleteSignIn();
  const [form] = Form.useForm<AcceptValues>();
  const values = Form.useWatch([], form) ?? {};
  const [error, setError] = useState<string | null>(null);
  const loginOk = LOGIN_PATTERN.test(values.login ?? '');

  const accept = useMutation({
    mutationFn: ({ login, password }: AcceptValues) =>
      authApi.acceptInvite(token, password, invite.existingAccount ? undefined : login),
    meta: { silent: true },
    onSuccess: ({ accessToken }) => completeSignIn(accessToken),
    onError: (e, { login }) => {
      if (e instanceof ApiError && e.is('AUTH_LOGIN_TAKEN', 'AUTH_LOGIN_INVALID')) {
        form.setFields([{ name: 'login', errors: [describeError(e, { login })] }]);
      } else setError(describeError(e));
    },
  });

  const role = invite.systemRole ? t(`common:role.${invite.systemRole}`) : invite.roleName;

  return (
    <>
      <Descriptions
        column={1}
        size="small"
        style={{ marginBottom: 16 }}
        items={[
          { key: 'role', label: t('invite.role'), children: role },
          { key: 'branch', label: t('invite.branch'), children: invite.branches ?? t('invite.allBranches') },
          { key: 'by', label: t('invite.invitedBy'), children: invite.invitedBy },
          { key: 'until', label: t('invite.validUntil'), children: formatDate(invite.expiresAt, 'dateTime') },
        ]}
      />
      <Typography.Paragraph>
        {invite.existingAccount ? t('invite.existingAccount') : t('invite.setCredentials')}
      </Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {invite.existingAccount ? (
        <Form<AcceptValues>
          layout="vertical"
          requiredMark={false}
          onFinish={(v) => {
            setError(null);
            accept.mutate(v);
          }}
        >
          <Form.Item
            name="password"
            label={t('invite.currentPassword')}
            rules={[{ required: true, message: t('ui:form.required') }]}
          >
            <Input.Password autoComplete="current-password" autoFocus />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={accept.isPending}>
            {t('invite.submit')}
          </Button>
        </Form>
      ) : (
        <Form<AcceptValues>
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ login: invite.suggestedLogin }}
          onFinish={(v) => {
            setError(null);
            accept.mutate({ ...v, login: v.login.trim().toLowerCase() });
          }}
        >
          <Form.Item
            name="login"
            label={t('invite.login')}
            extra={t('invite.loginHint', { phone: invite.maskedPhone })}
            rules={[{ pattern: LOGIN_PATTERN, required: true, message: t('invite.loginInvalid') }]}
            normalize={(v: string) => v.toLowerCase()}
          >
            <Input autoComplete="username" autoFocus />
          </Form.Item>
          <PasswordFields extra={[{ key: 'login', label: t('invite.loginOk'), done: loginOk }]} />
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={accept.isPending}
            disabled={!loginOk || !passwordReady(values)}
          >
            {t('invite.submit')}
          </Button>
        </Form>
      )}
      <Typography.Paragraph type="secondary" style={{ margin: '16px 0 0', fontSize: 13 }}>
        {t('invite.note')}
      </Typography.Paragraph>
    </>
  );
}

function InviteProblem({ error }: { error: Error }) {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const expired = error instanceof ApiError && error.is('AUTH_INVITE_EXPIRED');
  const phone = error instanceof ApiError ? String(error.params.maskedPhone ?? '') : '';

  return (
    <Result
      status={expired ? 'warning' : 'info'}
      title={expired ? t('invite.expiredTitle') : t('invite.notFoundTitle')}
      subTitle={expired ? t('invite.expiredBody', { phone }) : t('invite.notFoundBody')}
      extra={<Button onClick={() => void navigate('/login')}>{t('backToLogin')}</Button>}
    />
  );
}

export function InvitePage() {
  const { t } = useTranslation('auth');
  const { token = '' } = useParams();
  const query = useQuery({ queryKey: ['invite', token], queryFn: () => authApi.invite(token), retry: false });

  if (query.isError && query.error instanceof ApiError && query.error.status < 500) {
    return (
      <AuthCard title={t('invite.helpTitle')}>
        <InviteProblem error={query.error} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={query.data ? t('invite.title', { merchant: query.data.merchantName }) : t('invite.helpTitle')}
    >
      <QueryState query={query}>{(invite) => <InviteForm token={token} invite={invite} />}</QueryState>
    </AuthCard>
  );
}

/** `/invite` without a token: the link is in the SMS. */
export function InviteHelpPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();

  return (
    <AuthCard backToLogin title={t('invite.helpTitle')}>
      <Typography.Paragraph>{t('invite.helpBody')}</Typography.Paragraph>
      <Typography.Paragraph type="secondary">{t('invite.helpNote')}</Typography.Paragraph>
      <Button type="primary" block onClick={() => void navigate('/login')}>
        {t('backToLogin')}
      </Button>
    </AuthCard>
  );
}
