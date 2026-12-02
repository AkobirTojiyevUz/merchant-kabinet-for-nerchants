import { Alert, Button, Checkbox, Flex, Form, Modal, Select, Table, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { terminalsApi } from '../api';
import { useNewTerminals, useSignedMutation } from '../hooks';
import { useProductName } from '../labels';
import type { BranchOption, NewTerminal, NewTerminalsConnect } from '../types';

/** Banner on the terminals page when the acquirer registered new TIDs on the INN. */
export function NewTerminalsCard({ count, onOpen }: { count: number; onOpen: () => void }) {
  const { t } = useTranslation('terminals');
  return (
    <Alert
      type="info"
      showIcon
      title={t('fresh.title', { count })}
      description={t('fresh.body')}
      action={
        <Button type="primary" size="small" onClick={onOpen}>
          {t('fresh.open')}
        </Button>
      }
    />
  );
}

interface ModalProps {
  open: boolean;
  branches: BranchOption[];
  onClose: () => void;
}

/** Connect freshly found terminals: products, branch and one signature. */
export function NewTerminalsModal({ open, branches, onClose }: ModalProps) {
  const { t } = useTranslation(['terminals', 'ui']);
  const merchantId = useMerchantId();
  const productName = useProductName();
  const fresh = useNewTerminals(open);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [form] = Form.useForm<Omit<NewTerminalsConnect, 'tids'>>();

  const items = fresh.data?.items ?? [];
  const tids = selected ?? items.map((n) => n.tid);

  const connect = useSignedMutation({
    items: (request: NewTerminalsConnect) => [
      t('fresh.signItem', {
        tids: request.tids.join(', '),
        products: request.products.map(productName).join(', '),
      }),
    ],
    run: (request, signature) => terminalsApi.connectNew(merchantId, { ...request, signature }),
    success: ({ connected }) => t('fresh.done', { count: connected }),
  });

  const submit = (values: Omit<NewTerminalsConnect, 'tids'>) =>
    connect.mutate({ ...values, tids }, { onSuccess: onClose });

  return (
    <Modal
      open={open}
      width={720}
      title={t('fresh.modalTitle')}
      okText={t('fresh.submit')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ disabled: !tids.length, loading: connect.isPending }}
      onOk={() => form.submit()}
      onCancel={onClose}
      afterClose={() => setSelected(null)}
      destroyOnHidden
    >
      <Flex vertical gap={16}>
        <Table<NewTerminal>
          size="small"
          rowKey="tid"
          loading={fresh.isPending}
          pagination={false}
          dataSource={items}
          rowSelection={{ selectedRowKeys: tids, onChange: (keys) => setSelected(keys as string[]) }}
          columns={[
            {
              key: 'tid',
              dataIndex: 'tid',
              title: t('columns.terminal'),
              render: (tid: string) => <b className="mono">{tid}</b>,
            },
            { key: 'model', render: (_, n) => `${n.model} · ${n.acquirerBank}` },
            { key: 'address', dataIndex: 'address', title: t('columns.branch') },
          ]}
        />
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ products: ['uzcard'] satisfies ProductCode[], branchId: null }}
          onFinish={submit}
        >
          <Form.Item
            name="products"
            label={t('fresh.products')}
            rules={[{ required: true, message: t('ui:form.required') }]}
          >
            <Checkbox.Group
              options={(fresh.data?.products ?? []).map((p) => ({ value: p, label: productName(p) }))}
            />
          </Form.Item>
          <Form.Item name="branchId" label={t('fresh.branch')}>
            <Select
              options={[
                { value: null, label: t('fresh.branchNone') },
                ...branches.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </Form.Item>
        </Form>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {t('review.noteConnect')}
        </Typography.Text>
      </Flex>
    </Modal>
  );
}
