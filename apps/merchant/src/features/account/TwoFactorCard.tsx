import { useMutation, useQueryClient } from '@tanstack/react-query';
import { feedback, maskPhone, Pill } from '@uzcard/ui';
import { Button, Card, Flex, Form, Modal, Switch, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OtpField } from '@/features/auth/components/OtpField';
import { sessionKeys } from '@/shared/session/useSession';
import type { Me } from '@/shared/types/domain';
import { accountApi } from './api';

function ConfirmModal({ enable, phone, onClose }: { enable: boolean; phone: string; onClose: () => void }) {
  const { t } = useTranslation(['account', 'ui']);
  const queryClient = useQueryClient();
  const [form] = Form.useForm<{ code: string }>();
  const code = Form.useWatch('code', form) ?? '';
  const [sent, setSent] = useState(false);

  const send = useMutation({
    mutationFn: () => accountApi.sendTwoFactorCode(enable),
    onSuccess: () => {
      feedback.info(t('twoFactor.sent'));
      setSent(true);
    },
  });

  const confirm = useMutation({
    mutationFn: (value: string) => accountApi.setTwoFactor(enable, value),
    onSuccess: (me) => {
      queryClient.setQueryData(sessionKeys.me, me);
      feedback.success(enable ? t('twoFactor.enabled') : t('twoFactor.disabled'));
      onClose();
    },
  });

  return (
    <Modal
      open
      title={enable ? t('twoFactor.enableTitle') : t('twoFactor.disableTitle')}
      okText={t('ui:actions.confirm')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ disabled: !/^\d{6}$/.test(code), loading: confirm.isPending }}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">
        {enable ? t('twoFactor.enableHint') : t('twoFactor.disableHint')}
      </Typography.Paragraph>
      {sent ? (
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={({ code: value }) => confirm.mutate(value)}
        >
          <OtpField autoSubmit onResend={() => send.mutateAsync()} />
        </Form>
      ) : (
        <Button type="primary" block loading={send.isPending} onClick={() => send.mutate()}>
          {t('twoFactor.send', { phone: maskPhone(phone) })}
        </Button>
      )}
    </Modal>
  );
}

export function TwoFactorCard({ me }: { me: Me }) {
  const { t } = useTranslation('account');
  const [pending, setPending] = useState<boolean | null>(null);

  return (
    <Card
      title={t('twoFactor.title')}
      extra={
        <Switch
          checked={me.twoFactor}
          onChange={(next) => setPending(next)}
          aria-label={t('twoFactor.title')}
        />
      }
    >
      <Flex vertical gap={12}>
        <Typography.Text strong>{me.twoFactor ? t('twoFactor.on') : t('twoFactor.off')}</Typography.Text>
        <Typography.Text type="secondary">{t('twoFactor.text')}</Typography.Text>
        {me.twoFactor && (
          <Flex justify="space-between" align="center" gap={12} wrap>
            <Flex vertical>
              <Typography.Text>{t('twoFactor.otpRow')}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {t('twoFactor.otpRowHint', { phone: maskPhone(me.phone) })}
              </Typography.Text>
            </Flex>
            <Pill tone="success">{t('twoFactor.enabledBadge')}</Pill>
          </Flex>
        )}
      </Flex>
      {pending !== null && (
        <ConfirmModal enable={pending} phone={me.phone} onClose={() => setPending(null)} />
      )}
    </Card>
  );
}
