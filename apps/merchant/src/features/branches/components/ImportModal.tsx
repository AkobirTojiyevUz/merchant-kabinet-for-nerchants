import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import {
  CellText,
  feedback,
  formatDate,
  MODAL_TABLE_SCROLL,
  PHONE_QUERY,
  useAction,
  useMediaQuery,
} from '@uzcard/ui';
import { Button, Card, Col, Flex, Modal, Row, Spin, Statistic, Table, Typography, Upload } from 'antd';
import { useTranslation } from 'react-i18next';
import { downloadFile } from '@/shared/api';
import { merchantPath } from '@/shared/api';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { branchesApi, branchKeys } from '../api';
import type { ImportReport } from '../types';

const MAX_SIZE_MB = 10;

function ReportView({ report }: { report: ImportReport }) {
  const { t } = useTranslation('branches');
  const phone = useMediaQuery(PHONE_QUERY);
  const tiles = [
    { key: 'created', value: report.created, tone: undefined },
    { key: 'updated', value: report.updated, tone: undefined },
    { key: 'errors', value: report.errors.length, tone: 'var(--color-danger)' },
  ] as const;

  return (
    <Flex vertical gap={16}>
      <Typography.Text>
        <b>{report.fileName}</b>{' '}
        <span className="muted">
          {t('import.fileMeta', { rows: report.rows, date: formatDate(report.uploadedAt, 'short') })}
        </span>
      </Typography.Text>
      <Row gutter={12}>
        {tiles.map((tile) => (
          <Col span={8} key={tile.key}>
            <Card size="small">
              <Statistic
                title={t(`import.${tile.key}`)}
                value={tile.value}
                styles={{ content: { color: tile.tone } }}
              />
            </Card>
          </Col>
        ))}
      </Row>
      {report.errors.length > 0 && (
        <Table
          size="small"
          rowKey="row"
          pagination={false}
          scroll={MODAL_TABLE_SCROLL}
          dataSource={report.errors}
          columns={[
            { title: t('import.row'), dataIndex: 'row', width: phone ? 64 : 80 },
            ...(phone
              ? [
                  {
                    title: `${t('import.branch')} · ${t('import.error')}`,
                    key: 'error',
                    render: (_: unknown, e: ImportReport['errors'][number]) => (
                      <CellText strong primary={e.branch} secondary={e.message} />
                    ),
                  },
                ]
              : [
                  { title: t('import.branch'), dataIndex: 'branch' },
                  { title: t('import.error'), dataIndex: 'message' },
                ]),
          ]}
        />
      )}
    </Flex>
  );
}

/** Two-phase bulk import: the file is validated first, then only valid rows are applied. */
export function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['branches', 'ui']);
  const merchantId = useMerchantId();
  const { refreshContext } = useSession();

  const validate = useAction((file: File) => branchesApi.validateImport(merchantId, file));
  const apply = useAction((id: string) => branchesApi.applyImport(merchantId, id), {
    invalidate: [branchKeys.all(merchantId)],
    success: (r) => t('import.applied', { count: r.applied, skipped: r.skipped }),
  });

  const report = validate.data;
  const validRows = report ? report.rows - report.errors.length : 0;

  const close = () => {
    validate.reset();
    apply.reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      width={720}
      title={t('import.title')}
      onCancel={close}
      destroyOnHidden
      footer={
        report ? (
          <Flex justify="end" gap={8}>
            <Button onClick={close}>{t('ui:actions.close')}</Button>
            <Button
              type="primary"
              disabled={!validRows}
              loading={apply.isPending}
              onClick={() =>
                apply.mutate(report.id, {
                  onSuccess: () => {
                    void refreshContext();
                    close();
                  },
                })
              }
            >
              {t('import.apply', { count: validRows })}
            </Button>
          </Flex>
        ) : (
          <Button onClick={close}>{t('ui:actions.close')}</Button>
        )
      }
    >
      <Flex vertical gap={16}>
        <Typography.Text type="secondary">{t('import.hint')}</Typography.Text>
        <Flex gap={8} wrap>
          <Button
            icon={<DownloadOutlined />}
            onClick={() =>
              void downloadFile(
                merchantPath(merchantId, '/branches/import/template'),
                'branches-template.csv',
              )
            }
          >
            {t('import.template')}
          </Button>
          <Upload
            accept=".csv,.xlsx"
            showUploadList={false}
            beforeUpload={(file) => {
              if (file.size > MAX_SIZE_MB * 1024 * 1024) feedback.error(t('import.tooLarge'));
              else validate.mutate(file);
              return false;
            }}
          >
            <Button icon={<UploadOutlined />} loading={validate.isPending}>
              {report ? t('import.another') : t('import.choose')}
            </Button>
          </Upload>
        </Flex>
        {validate.isPending && (
          <Flex align="center" gap={8}>
            <Spin size="small" />
            {t('import.checking')}
          </Flex>
        )}
        {report && !validate.isPending && <ReportView report={report} />}
      </Flex>
    </Modal>
  );
}
