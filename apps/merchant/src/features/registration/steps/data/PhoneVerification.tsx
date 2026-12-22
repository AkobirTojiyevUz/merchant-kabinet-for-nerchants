import { isCompletePhone, PhoneInput, Pill, useAction } from '@uzcard/ui';
import { Button, Flex, Form, Input } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TaxIdType } from '@/shared/taxId';
import { registrationApi } from '../../api';
import type { RegistrationForm } from '../../types';

interface Props {
  sessionId: string;
  /** Whose phone it is: an organisation's or a sole proprietor's. */
  context: TaxIdType;
  verified: boolean;
  onVerified: () => void;
}

/** Phone + SMS code. Once confirmed the number is locked. */
export function PhoneVerification({ sessionId, context, verified, onVerified }: Props) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const phone = Form.useWatch('phone', form) ?? '';
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');

  const send = useAction((resend: boolean) => registrationApi.sendOtp(sessionId, phone).then(() => resend), {
    success: (resend) => (resend ? t('data.codeResent') : t('data.codeSent', { phone })),
  });
  const verify = useAction((value: string) => registrationApi.verifyOtp(sessionId, phone, value));

  const onCode = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6) verify.mutate(digits, { onSuccess: onVerified });
  };

  return (
    <>
      <Form.Item label={t('data.phone', { context })} required>
        <Flex gap={8}>
          <Form.Item name="phone" noStyle>
            <PhoneInput disabled={verified || sent} aria-label={t('data.phone', { context })} />
          </Form.Item>
          {verified ? (
            <Pill tone="success">{t('data.phoneVerified')}</Pill>
          ) : (
            !sent && (
              <Button
                disabled={!isCompletePhone(phone)}
                loading={send.isPending}
                onClick={() => send.mutate(false, { onSuccess: () => setSent(true) })}
              >
                {t('data.getCode')}
              </Button>
            )
          )}
        </Flex>
      </Form.Item>
      {sent && !verified && (
        <Form.Item
          label={t('ui:form.otp')}
          extra={
            <Button type="link" size="small" onClick={() => send.mutate(true)}>
              {t('data.resend')}
            </Button>
          }
        >
          <Input.OTP
            length={6}
            value={code}
            onChange={onCode}
            formatter={(v) => v.replace(/\D/g, '')}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            disabled={verify.isPending}
          />
        </Form.Item>
      )}
    </>
  );
}
