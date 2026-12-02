import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/shared/auth/useAuth';
import type { LoginPayload } from './api';
import styles from './LoginPage.module.css';
import { ApiError, LanguageSwitch } from '@uzcard/ui';

export function LoginPage() {
  const { t } = useTranslation(['auth', 'common', 'ui']);
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') return <Navigate to="/" replace />;

  const submit = async (values: LoginPayload) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(values);
      const from = (location.state as { from?: string } | null)?.from;
      await navigate(from ?? '/', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 423) setError(t('locked'));
      else if (e instanceof ApiError && e.status === 401) setError(t('invalidCredentials'));
      else setError(t('ui:state.networkError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <span className={styles.logo} aria-hidden>
          U
        </span>
        <Flex vertical>
          <span className={styles.brandName}>{t('common:app.name')}</span>
          <span className={styles.brandSub}>{t('common:app.product')}</span>
        </Flex>
        <span className={styles.spacer} />
        <LanguageSwitch />
      </header>

      <main className={styles.main}>
        <Card className={styles.card}>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {t('title')}
          </Typography.Title>
          <Typography.Text type="secondary">{t('subtitle')}</Typography.Text>

          {error && <Alert type="error" showIcon title={error} style={{ marginTop: 20 }} />}

          <Form<LoginPayload>
            layout="vertical"
            requiredMark={false}
            onFinish={(v) => void submit(v)}
            style={{ marginTop: 20 }}
          >
            <Form.Item
              name="login"
              label={t('login')}
              rules={[{ required: true, message: t('ui:form.required') }]}
            >
              <Input prefix={<UserOutlined />} autoComplete="username" autoFocus />
            </Form.Item>
            <Form.Item
              name="password"
              label={t('password')}
              rules={[{ required: true, message: t('ui:form.required') }]}
            >
              <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={submitting}>
              {t('submit')}
            </Button>
          </Form>

          <Typography.Paragraph type="secondary" style={{ margin: '16px 0 0', fontSize: 12 }}>
            {t('sessionHint')}
          </Typography.Paragraph>
        </Card>
      </main>
    </div>
  );
}
