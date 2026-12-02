import { useMutation } from '@tanstack/react-query';
import {
  ApiError,
  describeError,
  feedback,
  formatPhone,
  isCompletePhone,
  normalizePhone,
  PhoneInput,
} from '@uzcard/ui';
import { Alert, Button, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { authApi } from './api';
import { AuthCard } from './components/AuthCard';
import { OtpField } from './components/OtpField';
import { PasswordFields } from './components/PasswordFields';
import { passwordReady } from './components/passwordReady';

interface ResetValues {
  code: string;
  password: string;
  confirm: string;
}

function PhoneStep({ onSent }: { onSent: (phone: string) => void }) {
  const { t } = useTranslation('auth');
  const [phone, setPhone] = useState('+998 ');
  const request = useMutation({
    mutationFn: authApi.requestReset,
    onSuccess: (_, digits) => {
      feedback.info(t('reset.codeSent'));
      onSent(digits);
    },
  });

  return (
    <Form layout="vertical" requiredMark={false} onFinish={() => request.mutate(normalizePhone(phone))}>
      <Form.Item label={t('reset.phone')}>
        <PhoneInput value={phone} onChange={setPhone} autoFocus />
      </Form.Item>
      <Button
        type="primary"
        htmlType="submit"
        block
        loading={request.isPending}
        disabled={!isCompletePhone(phone)}
      >
        {t('reset.getCode')}
      </Button>
    </Form>
  );
}

function CodeStep({ phone, onChangePhone }: { phone: string; onChangePhone: () => void }) {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [form] = Form.useForm<ResetValues>();
  const values = Form.useWatch([], form) ?? {};
  const [error, setError] = useState<string | null>(null);

  const confirm = useMutation({
    mutationFn: ({ code, password }: ResetValues) => authApi.confirmReset(phone, code, password),
    meta: { silent: true },
    onSuccess: () => {
      feedback.success(t('reset.done'));
      void navigate('/login', { replace: true });
    },
    onError: (e) =>
      setError(e instanceof ApiError && e.status === 400 ? t('reset.invalidCode') : describeError(e)),
  });

  return (
    <Form<ResetValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={(v) => {
        setError(null);
        confirm.mutate(v);
      }}
    >
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Typography.Text strong>{formatPhone(phone)}</Typography.Text>
        <Button type="link" size="small" onClick={onChangePhone}>
          {t('reset.changePhone')}
        </Button>
      </Flex>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <OtpField onResend={() => authApi.requestReset(phone).then(() => feedback.info(t('reset.codeSent')))} />
      <PasswordFields />
      <Button
        type="primary"
        htmlType="submit"
        block
        loading={confirm.isPending}
        disabled={!/^\d{6}$/.test(values.code ?? '') || !passwordReady(values)}
      >
        {t('reset.submit')}
      </Button>
    </Form>
  );
}

export function ResetPage() {
  const { t } = useTranslation('auth');
  const [phone, setPhone] = useState<string | null>(null);

  return (
    <AuthCard backToLogin title={t('reset.title')} subtitle={t('reset.subtitle')}>
      {phone ? (
        <CodeStep phone={phone} onChangePhone={() => setPhone(null)} />
      ) : (
        <PhoneStep onSent={setPhone} />
      )}
    </AuthCard>
  );
}
