import { applyFieldErrors, isCompletePhone, PhoneInput, useAction } from '@uzcard/ui';
import { Form, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { registrationApi } from '../api';

interface Values {
  storeName: string;
  phone: string;
}

/** «Перезвоните мне» — creates a lead for Uzcard managers. Returns an opener and the modal element. */
export function useCallbackModal() {
  const { t } = useTranslation(['registration', 'ui']);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<Values>();
  const values = Form.useWatch([], form);
  const request = useAction((v: Values) => registrationApi.callback(v.storeName.trim(), v.phone), {
    success: t('callback.sent'),
  });

  const ready = !!values?.storeName?.trim() && isCompletePhone(values?.phone ?? '');

  const modal = (
    <Modal
      open={open}
      title={t('callback.title')}
      okText={t('callback.submit')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ disabled: !ready, loading: request.isPending }}
      onOk={() => form.submit()}
      onCancel={() => setOpen(false)}
      afterClose={() => form.resetFields()}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">{t('callback.text')}</Typography.Paragraph>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ phone: '+998 ' }}
        onFinish={(v) =>
          request.mutate(v, {
            onSuccess: () => setOpen(false),
            // the server names every wrong field at once
            onError: (error) => applyFieldErrors(form, error),
          })
        }
      >
        <Form.Item
          name="storeName"
          label={t('callback.storeName')}
          rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
        >
          <Input autoFocus maxLength={80} />
        </Form.Item>
        <Form.Item name="phone" label={t('ui:form.phone')}>
          <PhoneInput />
        </Form.Item>
      </Form>
    </Modal>
  );

  return [() => setOpen(true), modal] as const;
}
