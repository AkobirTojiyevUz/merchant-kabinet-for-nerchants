import { Button, Flex, Form, Input } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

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
  const [left, setLeft] = useState(COOLDOWN_SECONDS);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const resend = async () => {
    setSending(true);
    try {
      await onResend();
      setLeft(COOLDOWN_SECONDS);
    } finally {
      setSending(false);
    }
  };

  return (
    <Flex vertical gap={4}>
      <Form.Item
        name="code"
        label={t('ui:form.otp')}
        rules={[{ pattern: /^\d{6}$/, required: true, message: t('ui:form.otpInvalid') }]}
        style={{ marginBottom: 4 }}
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
