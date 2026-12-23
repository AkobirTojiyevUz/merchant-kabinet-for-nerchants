import { useMutation } from '@tanstack/react-query';
import { describeError, isCompletePhone, PhoneInput, Pill, useAction } from '@uzcard/ui';
import { Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCooldown } from '@/shared/lib/useCooldown';
import type { TaxIdType } from '@/shared/taxId';
import { registrationApi } from '../../api';
import type { FieldErrors } from '../../lib/useFieldErrors';
import type { RegistrationForm } from '../../types';
import styles from '../../registration.module.css';

const CODE_LENGTH = 6;
/** Used only when the server does not say how long to wait. */
const RESEND_SECONDS = 60;

interface Props {
  sessionId: string;
  /** Whose phone it is: an organisation's or a sole proprietor's. */
  context: TaxIdType;
  verified: boolean;
  onVerified: () => void;
  errors: FieldErrors;
}

/** Phone + SMS code. The number is locked while a code is on its way and once it is confirmed. */
export function PhoneVerification({ sessionId, context, verified, onVerified, errors }: Props) {
  const { t } = useTranslation(['registration', 'ui']);
  const form = Form.useFormInstance<RegistrationForm>();
  const phone = Form.useWatch('phone', form) ?? '';
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [failures, setFailures] = useState(0);
  const cooldown = useCooldown();

  const send = useAction(() => registrationApi.sendOtp(sessionId, phone));
  const verify = useMutation({
    mutationFn: (value: string) => registrationApi.verifyOtp(sessionId, phone, value),
    meta: { silent: true },
    onSuccess: onVerified,
    // the wrong digits go away and the cursor returns to the first box
    onError: () => {
      setCode('');
      setFailures((n) => n + 1);
    },
  });

  const sendCode = () =>
    send.mutate(undefined, {
      onSuccess: (result) => {
        cooldown.start(result?.resendIn || RESEND_SECONDS);
        setCode('');
        verify.reset();
        setSent(true);
      },
    });

  const onCode = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) verify.mutate(digits);
  };

  const waiting = sent && !verified;
  const phoneError = errors.errorOf('phone');
  // while the code is awaited its own box says what is wrong
  const codeError = phoneError ? undefined : errors.errorOf('code');
  const error = phoneError ?? (waiting ? undefined : codeError);
  const wrongCode = verify.error ? describeError(verify.error) : codeError && t('data.codeEnter');

  return (
    <>
      <Form.Item
        label={t('data.phone', { context })}
        htmlFor="phone"
        required
        validateStatus={error && 'error'}
        help={error ?? (verified || waiting ? undefined : t('data.phoneHint'))}
        data-field="phone"
      >
        <div className={styles.phoneRow}>
          <Form.Item name="phone" noStyle>
            <PhoneInput id="phone" disabled={verified || sent} onBlur={() => errors.leave('phone')} />
          </Form.Item>
          {verified && <Pill tone="success">{t('data.phoneVerified')}</Pill>}
          {!verified && !sent && (
            <span data-field="code">
              <Button disabled={!isCompletePhone(phone)} loading={send.isPending} onClick={sendCode}>
                {t('data.getCode')}
              </Button>
            </span>
          )}
          {waiting && <Button onClick={() => setSent(false)}>{t('data.changePhone')}</Button>}
        </div>
      </Form.Item>

      {waiting && (
        <div className={styles.codeBox} data-field="code">
          <div>
            <Typography.Text strong>{t('ui:form.otp')}</Typography.Text>
            <div className={styles.hint}>{t('data.codeSent', { phone })}</div>
          </div>
          <Input.OTP
            key={failures}
            length={CODE_LENGTH}
            value={code}
            onChange={onCode}
            formatter={(v) => v.replace(/\D/g, '')}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            status={wrongCode ? 'error' : undefined}
            disabled={verify.isPending}
          />
          {wrongCode && (
            <Typography.Text type="danger" role="alert">
              {wrongCode}
            </Typography.Text>
          )}
          <Button
            type="link"
            className={styles.inlineLink}
            disabled={cooldown.left > 0}
            loading={send.isPending}
            onClick={sendCode}
          >
            {cooldown.left > 0 ? t('data.resendIn', { seconds: cooldown.left }) : t('data.resend')}
          </Button>
        </div>
      )}
    </>
  );
}
