import { Button, Flex, Form, Input } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCooldown } from '@/shared/lib/useCooldown';

const COOLDOWN_SECONDS = 60;
const CODE_LENGTH = 6;

interface Props {
  /** Sends the code again; the cooldown restarts once it resolves. */
  onResend: () => Promise<unknown>;
  autoFocus?: boolean;
  /** Submit the surrounding form as soon as all digits are in (typed or pasted). */
  autoSubmit?: boolean;
}

/** Six-digit SMS code (form field `code`) with a resend link guarded by a cooldown. */
export function OtpField({ onResend, autoFocus = true, autoSubmit = false }: Props) {
  const { t } = useTranslation(['auth', 'ui']);
  const form = Form.useFormInstance();
  const { left, start } = useCooldown(COOLDOWN_SECONDS);
  const [sending, setSending] = useState(false);

  const resend = async () => {
    setSending(true);
    try {
      await onResend();
      start(COOLDOWN_SECONDS);
    } finally {
      setSending(false);
    }
  };

  return (
    <Flex vertical gap={10}>
      <Form.Item
        name="code"
        label={t('ui:form.otp')}
        rules={[{ pattern: /^\d{6}$/, required: true, message: t('ui:form.otpInvalid') }]}
        style={{ marginBottom: 0 }}
      >
        <Input.OTP
          length={CODE_LENGTH}
          autoComplete="one-time-code"
          inputMode="numeric"
          formatter={(v) => v.replace(/\D/g, '')}
          autoFocus={autoFocus}
          onChange={(code) => {
            if (autoSubmit && code.length === CODE_LENGTH) setTimeout(() => form.submit());
          }}
        />
      </Form.Item>
      <Button
        type="link"
        size="small"
        disabled={left > 0}
        loading={sending}
        onClick={() => void resend()}
        style={{ alignSelf: 'flex-start', paddingInline: 0 }}
      >
        {left > 0 ? t('otp.resendIn', { seconds: left }) : t('otp.resend')}
      </Button>
    </Flex>
  );
}
