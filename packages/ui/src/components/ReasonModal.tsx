import { Alert, Form, Input, Modal, Radio } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  open: boolean;
  title: ReactNode;
  /** Extra context shown above the field, e.g. consequences of the action. */
  description?: ReactNode;
  /** When set, the reason is picked from a list instead of typed. */
  options?: { value: string; label: ReactNode }[];
  okText?: ReactNode;
  danger?: boolean;
  fourEyes?: boolean;
  loading?: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

/** Collects a mandatory reason before a sensitive action (block, removal, rejection). */
export function ReasonModal({
  open,
  title,
  description,
  options,
  okText,
  danger,
  fourEyes,
  loading,
  onSubmit,
  onClose,
}: Props) {
  const { t } = useTranslation('ui');
  const [form] = Form.useForm<{ reason: string }>();
  const reason = Form.useWatch('reason', form);

  return (
    <Modal
      open={open}
      title={title}
      okText={okText ?? (fourEyes ? t('actions.sendForApproval') : t('actions.confirm'))}
      okButtonProps={{ danger, disabled: !reason?.trim(), loading }}
      cancelText={t('actions.cancel')}
      onOk={() => form.submit()}
      onCancel={onClose}
      afterClose={() => form.resetFields()}
      destroyOnHidden
    >
      {description && <p className="muted">{description}</p>}
      {fourEyes && <Alert type="info" showIcon title={t('fourEyes.hint')} style={{ marginBottom: 16 }} />}
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={({ reason: value }) => onSubmit(value.trim())}
      >
        <Form.Item
          name="reason"
          label={t('form.reason')}
          rules={[{ required: true, whitespace: true, message: t('form.reasonRequired') }]}
        >
          {options ? (
            <Radio.Group options={options} style={{ display: 'flex', flexDirection: 'column', gap: 8 }} />
          ) : (
            <Input.TextArea rows={3} maxLength={500} showCount autoFocus />
          )}
        </Form.Item>
      </Form>
    </Modal>
  );
}
