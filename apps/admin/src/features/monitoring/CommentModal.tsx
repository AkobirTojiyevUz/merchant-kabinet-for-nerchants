import { Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { monitoringApi, monitoringKeys } from './api';
import type { TerminalError } from './types';
import { useAction } from '@uzcard/ui';

interface Props {
  error: TerminalError | null;
  onClose: () => void;
}

export function CommentModal({ error, onClose }: Props) {
  const { t } = useTranslation(['monitoring', 'common', 'ui']);
  const [form] = Form.useForm<{ comment: string }>();
  const save = useAction(
    ({ tid, comment }: { tid: string; comment: string }) => monitoringApi.comment(tid, comment),
    {
      invalidate: [monitoringKeys.errors()],
      success: t('ui:state.saved'),
    },
  );

  useEffect(() => {
    if (error) form.setFieldsValue({ comment: error.comment ?? '' });
  }, [error, form]);

  return (
    <Modal
      open={error !== null}
      title={t('errors.commentTitle', { tid: error?.tid })}
      okText={t('ui:actions.save')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ loading: save.isPending }}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
      forceRender
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={({ comment }) => error && save.mutate({ tid: error.tid, comment }, { onSuccess: onClose })}
      >
        <Form.Item name="comment" label={t('ui:form.comment')}>
          <Input.TextArea
            rows={3}
            maxLength={300}
            showCount
            placeholder={t('errors.commentPlaceholder')}
            autoFocus
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
