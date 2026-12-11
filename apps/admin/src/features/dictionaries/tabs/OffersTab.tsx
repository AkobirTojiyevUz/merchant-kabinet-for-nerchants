import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Row,
  Segmented,
  Table,
  Typography,
  type TableProps,
} from 'antd';
import { ConfirmButton, FileField, formatDate, formatNumber, useAction, useUrlFilters } from '@uzcard/ui';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import type { OfferDocument } from '@/shared/types/domain';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { OfferVersion } from '../types';

const DOCUMENTS: OfferDocument[] = ['uzcard', 'platform', 'islamic'];

interface DraftForm {
  version: string;
  effectiveFrom: Dayjs;
  signDays: number;
  file: File;
}

function nextVersion(versions: OfferVersion[]) {
  const latest = versions
    .map((v) => v.version.split('.').map(Number))
    .sort(([a1, a2], [b1, b2]) => b1 - a1 || b2 - a2)[0];
  return latest ? `${latest[0]}.${latest[1] + 1}` : '1.0';
}

function NewVersionCard({ document, versions }: { document: OfferDocument; versions: OfferVersion[] }) {
  const { t } = useTranslation(['dictionaries', 'common', 'ui']);
  const [form] = Form.useForm<DraftForm>();
  const publish = useAction(
    ({ effectiveFrom, ...draft }: DraftForm) =>
      dictionariesApi.publishOffer(document, { ...draft, effectiveFrom: effectiveFrom.format('YYYY-MM-DD') }),
    { invalidate: [['approvals'], ['navigation']], success: t('ui:state.sentForApproval') },
  );
  const suggested = nextVersion(versions);

  return (
    <Card title={t('offers.newTitle', { document: t(`common:offerDocument.${document}`) })}>
      <Form<DraftForm>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ version: suggested, effectiveFrom: dayjs().add(14, 'day'), signDays: 30 }}
        onFinish={(values) => publish.mutate(values, { onSuccess: () => form.resetFields(['file']) })}
      >
        <Flex gap={12}>
          <Form.Item
            name="version"
            label={t('offers.version')}
            style={{ flex: 1 }}
            rules={[
              { required: true, pattern: /^\d+\.\d+$/, message: t('offers.versionInvalid') },
              {
                validator: (_, value: string) =>
                  versions.some((v) => v.version === value)
                    ? Promise.reject(new Error(t('offers.versionExists')))
                    : Promise.resolve(),
              },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="signDays"
            label={t('offers.signDays')}
            style={{ flex: 1 }}
            rules={[{ required: true, message: t('ui:form.required') }]}
          >
            <InputNumber min={1} max={180} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Flex>
        <Form.Item
          name="effectiveFrom"
          label={t('offers.effectiveFrom')}
          rules={[{ required: true, message: t('ui:form.required') }]}
        >
          <DatePicker
            format="DD.MM.YYYY"
            style={{ width: '100%' }}
            disabledDate={(d) => d.isBefore(dayjs(), 'day')}
          />
        </Form.Item>
        <Form.Item
          name="file"
          label={t('offers.file')}
          rules={[{ required: true, message: t('offers.fileRequired') }]}
        >
          <FileField
            accept=".pdf,application/pdf"
            maxSizeMb={10}
            tooLargeText={t('offers.fileTooLarge')}
            buttonText={t('offers.pickPdf')}
          />
        </Form.Item>
        <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
          {t('offers.notice')}
        </Typography.Paragraph>
        <Button type="primary" htmlType="submit" loading={publish.isPending}>
          {t('ui:actions.sendForApproval')}
        </Button>
      </Form>
    </Card>
  );
}

export function OffersTab() {
  const { t } = useTranslation(['dictionaries', 'common', 'ui']);
  const { can } = useAuth();
  const [{ doc }, setFilters] = useUrlFilters({ doc: 'uzcard' });
  const document = (DOCUMENTS as string[]).includes(doc) ? (doc as OfferDocument) : 'uzcard';
  const query = useQuery(dictionaryQueries.offers(document));
  const withdraw = useAction(dictionariesApi.withdrawOffer, {
    invalidate: [dictionaryKeys.offers(document), ['approvals'], ['navigation']],
    success: t('ui:state.sentForApproval'),
  });

  const columns: TableProps<OfferVersion>['columns'] = [
    { title: t('offers.columns.version'), dataIndex: 'version', render: (v: string) => <b>{v}</b> },
    {
      title: t('offers.columns.effectiveFrom'),
      dataIndex: 'effectiveFrom',
      render: (d: string) => formatDate(d),
    },
    {
      title: t('offers.columns.signDeadline'),
      dataIndex: 'signDeadline',
      render: (d: string | null) => formatDate(d),
    },
    {
      title: t('offers.columns.signed'),
      key: 'signed',
      render: (_, v) =>
        v.unsigned === null ? (
          formatNumber(v.signed)
        ) : (
          <Flex vertical>
            <span style={{ whiteSpace: 'nowrap' }}>{formatNumber(v.signed)}</span>
            <Typography.Text type="warning" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
              {t('offers.signedWithPending', { unsigned: formatNumber(v.unsigned) })}
            </Typography.Text>
          </Flex>
        ),
    },
    {
      title: t('offers.columns.status'),
      key: 'status',
      render: (_, v) =>
        v.withdrawing ? (
          <Pill tone="warning">{t('offers.withdrawPending')}</Pill>
        ) : (
          <StatusBadge group="offer" value={v.status} />
        ),
    },
    {
      title: t('offers.columns.file'),
      dataIndex: 'fileName',
      render: (name: string) => <span className="muted">{name}</span>,
    },
    ...(can('offers.publish')
      ? [
          {
            key: 'withdraw',
            align: 'right' as const,
            render: (_: unknown, v: OfferVersion) =>
              v.status === 'signing' &&
              !v.withdrawing && (
                <ConfirmButton
                  size="small"
                  danger
                  confirm={t('offers.withdrawConfirm', { version: v.version })}
                  description={t('offers.withdrawHint')}
                  loading={withdraw.isPending && withdraw.variables === v.id}
                  onConfirm={() => withdraw.mutate(v.id)}
                >
                  {t('offers.withdraw')}
                </ConfirmButton>
              ),
          },
        ]
      : []),
  ];

  return (
    <Flex vertical gap={16}>
      <Segmented<OfferDocument>
        value={document}
        onChange={(value) => setFilters({ doc: value })}
        options={DOCUMENTS.map((d) => ({ value: d, label: t(`common:offerDocument.${d}`) }))}
        style={{ alignSelf: 'flex-start' }}
      />
      <Alert type="info" showIcon title={t('offers.rule')} />
      <Row gutter={[16, 16]} align="top">
        <Col xs={24} xxl={can('offers.publish') ? 16 : 24}>
          <Card styles={{ body: { padding: 0 } }}>
            <Table<OfferVersion>
              rowKey="id"
              columns={columns}
              dataSource={query.data}
              loading={query.isFetching}
              pagination={false}
              scroll={{ x: 820 }}
            />
          </Card>
        </Col>
        {can('offers.publish') && (
          <Col xs={24} xxl={8}>
            {query.data && <NewVersionCard key={document} document={document} versions={query.data} />}
          </Col>
        )}
      </Row>
      {!can('offers.publish') && <Typography.Text type="secondary">{t('offers.readOnly')}</Typography.Text>}
    </Flex>
  );
}
