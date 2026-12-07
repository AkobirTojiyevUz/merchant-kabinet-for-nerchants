import { Button, Drawer, Flex, Form, Typography } from 'antd';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props<T> {
  open: boolean;
  title: ReactNode;
  submitText: ReactNode;
  note?: ReactNode;
  /** Values of the record being edited; omitted for a new one. */
  initialValues?: Partial<T>;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: T) => void;
  children: ReactNode;
}

/**
 * Side panel with a single form: create and edit flows across the admin.
 * The form is rebuilt on every opening, so it always starts from `initialValues`.
 */
export function FormDrawer<T extends object>({
  open,
  title,
  submitText,
  note,
  initialValues,
  loading,
  onClose,
  onSubmit,
  children,
}: Props<T>) {
  const { t } = useTranslation('ui');
  const formId = useId();

  return (
    <Drawer
      open={open}
      title={title}
      size={460}
      onClose={onClose}
      destroyOnHidden
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose}>{t('actions.cancel')}</Button>
          <Button type="primary" htmlType="submit" form={formId} loading={loading}>
            {submitText}
          </Button>
        </Flex>
      }
    >
      <Form<T>
        id={formId}
        layout="vertical"
        requiredMark={false}
        initialValues={initialValues}
        onFinish={onSubmit}
      >
        {children}
      </Form>
      {note && <Typography.Paragraph type="secondary">{note}</Typography.Paragraph>}
    </Drawer>
  );
}
