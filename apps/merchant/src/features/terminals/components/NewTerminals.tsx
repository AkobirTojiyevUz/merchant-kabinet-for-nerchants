import { CellText, feedback, joinMeta, MODAL_TABLE_SCROLL, PHONE_QUERY, useMediaQuery } from '@uzcard/ui';
import { Alert, Button, Checkbox, Flex, Form, Modal, Select, Skeleton, Table, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { numericId } from '@/shared/api';
import { useCanConnectProduct, useSummaries } from '@/features/products/api';
import { useSession } from '@/shared/session/useSession';
import type { ProductCode } from '@/shared/types/domain';
import { useConnectNewTerminals, useNewTerminals } from '../hooks';
import { useProductName } from '../labels';
import type { BranchOption, NewTerminal, NewTerminalsConnect } from '../types';

/** Banner on the terminals page when the acquirer registered new TIDs on the INN. */
export function NewTerminalsCard({ count, onOpen }: { count: number; onOpen: () => void }) {
  const { taxIdType } = useSession();
  const { t } = useTranslation('terminals');
  return (
    <Alert
      type="info"
      showIcon
      title={t('fresh.title', { count })}
      description={t('fresh.body', { context: taxIdType })}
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
  /** Ticked at the start; BNPL by default. */
  product?: ProductCode;
  branches: BranchOption[];
  onClose: () => void;
}

/** Select value for «Новый филиал»: terminals stay unbound and the branch form opens with them ticked. */
const NEW_BRANCH = 'new';

type ModalValues = Pick<NewTerminalsConnect, 'products'> & { branchId: string };

/** Connect freshly found terminals: products, branch and one signature. */
export function NewTerminalsModal({ open, product = 'bnpl', branches, onClose }: ModalProps) {
  const { t } = useTranslation(['terminals', 'products', 'ui']);
  const navigate = useNavigate();
  const productName = useProductName();
  const fresh = useNewTerminals(open);
  // what is ticked at the start depends on what the business allows
  const { isLoading: checking } = useSummaries();
  const canConnectProduct = useCanConnectProduct();
  const [selected, setSelected] = useState<string[] | null>(null);
  const [form] = Form.useForm<ModalValues>();
  const branchId = Form.useWatch('branchId', form);

  const items = fresh.data?.items ?? [];
  const products = fresh.data?.products ?? [];
  const tids = selected ?? items.map((n) => n.tid);

  const connect = useConnectNewTerminals();
  const phone = useMediaQuery(PHONE_QUERY);

  const submit = ({ products, branchId: target }: ModalValues) => {
    const toNewBranch = target === NEW_BRANCH;
    connect.mutate(
      { products, tids, branchId: toNewBranch ? null : numericId(target) },
      {
        onSuccess: () => {
          onClose();
          if (!toNewBranch) return;
          feedback.info(t('fresh.fillBranch'));
          void navigate(`/cabinet/branches/new?tids=${tids.join(',')}`);
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      width={720}
      title={t('fresh.modalTitle')}
      okText={t('fresh.submit')}
      cancelText={t('ui:actions.cancel')}
      okButtonProps={{ disabled: !tids.length || checking, loading: connect.isPending }}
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
          scroll={MODAL_TABLE_SCROLL}
          dataSource={items}
          rowSelection={{ selectedRowKeys: tids, onChange: (keys) => setSelected(keys as string[]) }}
          columns={
            phone
              ? [
                  {
                    key: 'terminal',
                    title: t('columns.terminal'),
                    render: (_, n) => (
                      <CellText
                        strong
                        primary={<span className="mono">{n.tid}</span>}
                        secondary={joinMeta(n.model, n.acquirerBank, n.address ?? '—')}
                      />
                    ),
                  },
                ]
              : [
                  {
                    key: 'tid',
                    dataIndex: 'tid',
                    title: t('columns.terminal'),
                    render: (tid: string) => <b className="mono">{tid}</b>,
                  },
                  { key: 'model', render: (_, n) => joinMeta(n.model, n.acquirerBank) },
                  { key: 'address', title: t('columns.branch'), render: (_, n) => n.address ?? '—' },
                ]
          }
        />
        {checking ? (
          <Skeleton active />
        ) : (
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{
              products: [product].filter(canConnectProduct),
              branchId: branches[0]?.id ?? NEW_BRANCH,
            }}
            onFinish={submit}
          >
            <Form.Item
              name="products"
              label={t('fresh.products')}
              extra={products.every(canConnectProduct) ? undefined : t('products:unavailable.category')}
              rules={[{ required: true, message: t('ui:form.required') }]}
            >
              <Checkbox.Group
                options={products.map((p) => ({
                  value: p,
                  label: productName(p),
                  disabled: !canConnectProduct(p),
                }))}
              />
            </Form.Item>
            <Form.Item
              name="branchId"
              label={t('fresh.branch')}
              extra={branchId === NEW_BRANCH ? t('fresh.newBranchNote') : undefined}
            >
              <Select
                options={[
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                  { value: NEW_BRANCH, label: t('fresh.newBranch') },
                ]}
              />
            </Form.Item>
          </Form>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {t('review.noteConnect')}
        </Typography.Text>
      </Flex>
    </Modal>
  );
}
