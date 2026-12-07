import { Form, Input } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UZ_PHONE_PATTERN } from '@uzcard/ui';

export function PhoneField({ name, label }: { name: string; label: ReactNode }) {
  const { t } = useTranslation('ui');
  return (
    <Form.Item
      name={name}
      label={label}
      initialValue="+998 "
      rules={[{ required: true, pattern: UZ_PHONE_PATTERN, message: t('form.phoneInvalid') }]}
    >
      <Input inputMode="tel" autoComplete="off" maxLength={17} />
    </Form.Item>
  );
}
