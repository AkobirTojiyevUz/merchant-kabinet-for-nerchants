import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError, describeError, feedback } from '@uzcard/ui';
import { Alert, Button, Card, Flex, Form, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PasswordFields } from '@/features/auth/components/PasswordFields';
import { passwordReady } from '@/features/auth/components/passwordReady';
import { accountApi, sessionsQuery } from './api';

interface Values {
  current: string;
  password: string;
  confirm: string;
}

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(['account', 'ui']);
  const queryClient = useQueryClient();
  const [form] = Form.useForm<Values>();
  const values = Form.useWatch([], form) ?? {};
  const [error, setError] = useState<string | null>(null);

  const change = useMutation({
    mutationFn: ({ current, password }: Values) => accountApi.changePassword(current, password),
    meta: { silent: true },
    onSuccess: () => {
      feedback.success(t('password.done'));
      void queryClient.invalidateQueries({ queryKey: sessionsQuery.queryKey });
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.is('ACCOUNT_PASSWORD_WRONG'))
        form.setFields([{ name: 'current', errors: [describeError(e)] }]);
      else if (e instanceof ApiError && e.is('ACCOUNT_PASSWORD_SAME', 'AUTH_PASSWORD_WEAK'))
        form.setFields([{ name: 'password', errors: [describeError(e)] }]);
      else setError(describeError(e));
    },
  });

  const submit = (v: Values) => {
    setError(null);
    if (v.current === v.password) {
      feedback.error(t('password.same'));
      return;
    }
    change.mutate(v);
  };

  return (
    <Modal
      open
      title={t('password.change')}
      okText={t('password.save')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ loading: change.isPending, disabled: !values.current || !passwordReady(values) }}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Form<Values> form={form} layout="vertical" requiredMark={false} onFinish={submit}>
        <Form.Item name="current" label={t('password.current')}>
          <Input.Password autoComplete="current-password" autoFocus />
        </Form.Item>
        <PasswordFields />
        <button type="submit" hidden />
      </Form>
    </Modal>
  );
}

export function PasswordCard() {
  const { t } = useTranslation('account');
  const [open, setOpen] = useState(false);

  return (
    <Card title={t('password.title')}>
      <Flex vertical gap={12} align="start">
        <Typography.Text type="secondary">{t('password.note')}</Typography.Text>
        <Button onClick={() => setOpen(true)}>{t('password.change')}</Button>
      </Flex>
      {open && <ChangePasswordModal onClose={() => setOpen(false)} />}
    </Card>
  );
}
