import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  Radio,
  Row,
  Segmented,
  Select,
  Timeline,
  Typography,
} from 'antd';
import { formatDate, PageHeader, QueryState, useAction } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import type { Channel } from '@/shared/types/domain';
import { merchantKeys, merchantQueries, merchantsApi } from './api';
import { useBindingLabel } from './labels';
import type { MerchantDetails, ReassignPayload, ReassignReason } from './types';

const CHANNELS: Channel[] = ['agent', 'bank', 'self', 'landing'];
const REASONS: ReassignReason[] = ['agent_left', 'binding_mistake', 'channel_dispute'];

const needsOwner = (channel: Channel | undefined): channel is 'agent' | 'bank' =>
  channel === 'agent' || channel === 'bank';

function ReassignForm({ merchant }: { merchant: MerchantDetails }) {
  const { t } = useTranslation(['merchants', 'common', 'ui']);
  const navigate = useNavigate();
  const bindingLabel = useBindingLabel();
  const [form] = Form.useForm<ReassignPayload>();
  const channel = Form.useWatch('channel', form);
  const owners = useQuery({ ...merchantQueries.channelOwners(), enabled: needsOwner(channel) });

  const submit = useAction((payload: ReassignPayload) => merchantsApi.reassign(merchant.id, payload), {
    invalidate: [merchantKeys.all, ['approvals'], ['navigation']],
    success: t('ui:state.sentForApproval'),
  });

  const isSameBinding = (values: ReassignPayload) =>
    values.channel === merchant.binding.channel &&
    (values.ownerId ?? undefined) === merchant.binding.owner?.id;

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={16}>
        <Card>
          <Alert
            type="info"
            title={
              <>
                <span className="muted">{t('reassign.current')}: </span>
                <b>{`${bindingLabel(merchant.binding)} · ${formatDate(merchant.binding.since)}`}</b>
              </>
            }
            style={{ marginBottom: 20 }}
          />
          <Form<ReassignPayload>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{ channel: merchant.binding.channel }}
            onValuesChange={(changed) => {
              if ('channel' in changed) form.setFieldValue('ownerId', undefined);
            }}
            onFinish={(values) =>
              submit.mutate(values, { onSuccess: () => void navigate(`/merchants/${merchant.id}`) })
            }
          >
            <Form.Item name="channel" label={t('reassign.channel')}>
              <Segmented<Channel>
                options={CHANNELS.map((c) => ({ value: c, label: t(`common:channel.${c}`) }))}
              />
            </Form.Item>

            {needsOwner(channel) && (
              <Form.Item
                name="ownerId"
                label={t('reassign.owner')}
                rules={[{ required: true, message: t('ui:form.required') }]}
              >
                <Select
                  showSearch={{ optionFilterProp: 'label' }}
                  loading={owners.isPending}
                  placeholder={t('reassign.ownerPlaceholder')}
                  options={owners.data
                    ?.filter((o) => o.channel === channel)
                    .map((o) => ({ value: o.id, label: o.name }))}
                />
              </Form.Item>
            )}

            <Form.Item
              name="reason"
              label={t('reassign.reason')}
              rules={[{ required: true, message: t('ui:form.reasonRequired') }]}
            >
              <Radio.Group
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                options={REASONS.map((r) => ({ value: r, label: t(`reassign.reasons.${r}`) }))}
              />
            </Form.Item>

            <Form.Item name="comment" label={t('reassign.comment')}>
              <Input.TextArea rows={3} maxLength={500} showCount />
            </Form.Item>

            <Typography.Paragraph type="secondary">{t('reassign.impact')}</Typography.Paragraph>

            <Form.Item shouldUpdate noStyle>
              {() => {
                const same = isSameBinding(form.getFieldsValue());
                return (
                  <>
                    {same && (
                      <Typography.Paragraph type="warning">{t('reassign.sameBinding')}</Typography.Paragraph>
                    )}
                    <Button type="primary" htmlType="submit" loading={submit.isPending} disabled={same}>
                      {t('ui:actions.sendForApproval')}
                    </Button>
                  </>
                );
              }}
            </Form.Item>
          </Form>
        </Card>
      </Col>

      <Col xs={24} xl={8}>
        <Card title={t('detail.history')}>
          {merchant.channelHistory.length ? (
            <Timeline
              items={merchant.channelHistory.map((event) => ({
                key: event.at,
                title: formatDate(event.at, 'dateTime'),
                content: (
                  <>
                    <div>{bindingLabel(event.binding)}</div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {[event.by, event.note].filter(Boolean).join(' · ')}
                    </Typography.Text>
                  </>
                ),
              }))}
            />
          ) : (
            <Typography.Text type="secondary">{t('reassign.historyEmpty')}</Typography.Text>
          )}
        </Card>
      </Col>
    </Row>
  );
}

export function ReassignPage() {
  const { t } = useTranslation(['merchants', 'ui']);
  const { id = '' } = useParams();
  const query = useQuery(merchantQueries.detail(id));

  return (
    <div className="page">
      <QueryState query={query}>
        {(merchant) => (
          <>
            <PageHeader
              back={{ to: `/merchants/${merchant.id}`, label: merchant.name }}
              title={t('reassign.title')}
            />
            <ReassignForm merchant={merchant} />
          </>
        )}
      </QueryState>
    </div>
  );
}
