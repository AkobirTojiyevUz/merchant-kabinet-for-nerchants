import { checkPassword, PasswordChecklist, type ChecklistItem } from '@uzcard/ui';
import { Form, Input } from 'antd';
import { useTranslation } from 'react-i18next';

interface Props {
  /** Extra leading requirements in the checklist, e.g. "login is valid". */
  extra?: ChecklistItem[];
}

/**
 * New password + confirmation with the live policy checklist. Used by password
 * reset, invite acceptance and password change; values: `password`, `confirm`.
 */
export function PasswordFields({ extra }: Props) {
  const { t } = useTranslation('auth');
  const form = Form.useFormInstance<{ password?: string; confirm?: string }>();
  const password = Form.useWatch('password', form) ?? '';
  const confirm = Form.useWatch('confirm', form) ?? '';

  return (
    <>
      <Form.Item
        name="password"
        label={t('password.new')}
        rules={[
          {
            validator: (_, value?: string) =>
              checkPassword(value ?? '', value ?? '').valid
                ? Promise.resolve()
                : Promise.reject(new Error(t('password.weak'))),
          },
        ]}
      >
        <Input.Password placeholder={t('password.placeholder')} autoComplete="new-password" />
      </Form.Item>
      <Form.Item
        name="confirm"
        label={t('password.confirm')}
        dependencies={['password']}
        rules={[
          ({ getFieldValue }) => ({
            validator: (_, value?: string) =>
              value && value === getFieldValue('password')
                ? Promise.resolve()
                : Promise.reject(new Error(t('password.mismatch'))),
          }),
        ]}
      >
        <Input.Password placeholder={t('password.confirmPlaceholder')} autoComplete="new-password" />
      </Form.Item>
      <div style={{ marginBottom: 20 }}>
        <PasswordChecklist password={password} confirm={confirm} extra={extra} />
      </div>
    </>
  );
}
