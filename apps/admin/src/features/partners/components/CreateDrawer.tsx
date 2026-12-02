import { Button, Drawer, Flex, Form, Input, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UZ_PHONE_PATTERN } from '@uzcard/ui';

interface Props<T> {
  open: boolean;
  title: ReactNode;
  submitText: ReactNode;
  note?: ReactNode;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: T) => void;
  children: ReactNode;
}

/** Side panel with a single form: used for every "create partner" flow. */
export function CreateDrawer<T extends object>({
  open,
  title,
  submitText,
  note,
  loading,
  onClose,
  onSubmit,
  children,
}: Props<T>) {
  const { t } = useTranslation(['common', 'ui']);
  const [form] = Form.useForm<T>();

  return (
    <Drawer
      open={open}
      title={title}
      size={440}
      onClose={onClose}
      afterOpenChange={(visible) => {
        if (!visible) form.resetFields();
      }}
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>{t('ui:actions.cancel')}</Button>
          <Button type="primary" loading={loading} onClick={() => form.submit()}>
            {submitText}
          </Button>
        </Flex>
      }
    >
      <Form<T> form={form} layout="vertical" requiredMark={false} onFinish={onSubmit}>
        {children}
      </Form>
      {note && <Typography.Paragraph type="secondary">{note}</Typography.Paragraph>}
    </Drawer>
  );
}

export function PhoneField({ name, label }: { name: string; label: ReactNode }) {
  const { t } = useTranslation(['common', 'ui']);
  return (
    <Form.Item
      name={name}
      label={label}
      initialValue="+998 "
      rules={[{ required: true, pattern: UZ_PHONE_PATTERN, message: t('ui:form.phoneInvalid') }]}
    >
      <Input inputMode="tel" autoComplete="off" maxLength={17} />
    </Form.Item>
  );
}
