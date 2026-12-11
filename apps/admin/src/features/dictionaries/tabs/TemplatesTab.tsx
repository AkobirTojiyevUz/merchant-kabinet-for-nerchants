import { useQuery } from '@tanstack/react-query';
import { Button, Card, Checkbox, Flex, Form, Input, Table, Tag, Typography, type TableProps } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { Pill } from '@/shared/ui/StatusBadge';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { LocalizedText, NotificationChannels, NotificationEvent, NotificationTemplate } from '../types';
import { formatDate, QueryState, useAction, useUrlFilters } from '@uzcard/ui';

type Lang = keyof LocalizedText;
const LANGS: Lang[] = ['ru', 'uz'];

const placeholdersIn = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

function TemplateEditor({ template }: { template: NotificationTemplate }) {
  const { t } = useTranslation(['dictionaries', 'common', 'ui']);
  const { can } = useAuth();
  const [form] = Form.useForm<LocalizedText>();
  const fields = useRef<Record<Lang, TextAreaRef | null>>({ ru: null, uz: null });
  const lastFocused = useRef<Lang>('ru');
  const editable = can('dictionaries.manage');

  const save = useAction((text: LocalizedText) => dictionariesApi.updateTemplate(template.event, text), {
    invalidate: [dictionaryKeys.templates()],
    success: t('templates.saved'),
  });

  const insert = (name: string) => {
    const lang = lastFocused.current;
    const el = fields.current[lang]?.resizableTextArea?.textArea;
    const value = form.getFieldValue(lang) as string;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const token = `{${name}}`;
    form.setFieldValue(lang, value.slice(0, start) + token + value.slice(end));
    void form.validateFields([lang]);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const allowedOnly = (_: unknown, text: string | undefined) => {
    const unknown = placeholdersIn(text ?? '').filter((p) => !template.placeholders.includes(p));
    return unknown.length
      ? Promise.reject(
          new Error(t('templates.unknownPlaceholder', { names: unknown.map((p) => `{${p}}`).join(', ') })),
        )
      : Promise.resolve();
  };

  return (
    <Card
      title={t(`templates.events.${template.event}`)}
      extra={
        <span className="muted">
          {t('templates.updatedAt', { date: formatDate(template.updatedAt, 'dateTime') })}
        </span>
      }
    >
      <Form<LocalizedText>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={template.text}
        disabled={!editable}
        onFinish={(text) => save.mutate(text)}
      >
        {LANGS.map((lang) => (
          <Form.Item
            key={lang}
            name={lang}
            label={t(lang === 'ru' ? 'templates.textRu' : 'templates.textUz')}
            rules={[
              { required: true, whitespace: true, message: t('ui:form.required') },
              { validator: allowedOnly },
            ]}
          >
            <Input.TextArea
              ref={(node) => {
                fields.current[lang] = node;
              }}
              onFocus={() => {
                lastFocused.current = lang;
              }}
              autoSize={{ minRows: 3, maxRows: 8 }}
              maxLength={480}
              showCount
            />
          </Form.Item>
        ))}

        {editable && template.placeholders.length > 0 && (
          <Flex gap={8} align="center" wrap style={{ marginBottom: 16 }}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {t('templates.placeholders')}
            </Typography.Text>
            {template.placeholders.map((name) => (
              <Tag
                key={name}
                color="purple"
                className="mono"
                style={{ cursor: 'pointer' }}
                onClick={() => insert(name)}
              >
                {`{${name}}`}
              </Tag>
            ))}
          </Flex>
        )}

        <Flex gap={12} align="center" wrap>
          {editable && (
            <Button type="primary" htmlType="submit" loading={save.isPending}>
              {t('ui:actions.save')}
            </Button>
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {t('templates.noRelease')}
          </Typography.Text>
        </Flex>
      </Form>
    </Card>
  );
}

/** Which events go out, and by which channel; the event name opens its text below. */
function ChannelMatrix({
  templates,
  selected,
  onSelect,
}: {
  templates: NotificationTemplate[];
  selected: NotificationEvent | undefined;
  onSelect: (event: NotificationEvent) => void;
}) {
  const { t } = useTranslation(['dictionaries', 'ui']);
  const { can } = useAuth();
  const editable = can('dictionaries.manage');
  const update = useAction(dictionariesApi.updateNotification, {
    invalidate: [dictionaryKeys.templates()],
    success: (tpl, settings) =>
      settings.enabled === undefined
        ? t('templates.channelsSaved')
        : t(tpl.enabled ? 'templates.enabledToast' : 'templates.disabledToast'),
  });
  const busy = (event: NotificationEvent) => update.isPending && update.variables.event === event;

  const channel = (key: keyof NotificationChannels) => ({
    title: t(`templates.channels.${key}`),
    key,
    align: 'center' as const,
    width: 120,
    render: (_: unknown, tpl: NotificationTemplate) => (
      <Checkbox
        aria-label={`${t(`templates.events.${tpl.event}`)} · ${t(`templates.channels.${key}`)}`}
        checked={tpl.channels[key]}
        disabled={!editable || !tpl.enabled || busy(tpl.event) || (key === 'sms' && tpl.mandatory)}
        onChange={(e) =>
          update.mutate({ event: tpl.event, channels: { ...tpl.channels, [key]: e.target.checked } })
        }
      />
    ),
  });

  const columns: TableProps<NotificationTemplate>['columns'] = [
    {
      title: t('templates.columns.event'),
      key: 'event',
      render: (_, tpl) => (
        <Flex vertical align="flex-start">
          <Button
            type="link"
            style={{ padding: 0, height: 'auto', fontWeight: tpl.event === selected ? 600 : undefined }}
            onClick={() => onSelect(tpl.event)}
          >
            {t(`templates.events.${tpl.event}`)}
          </Button>
          {tpl.mandatory && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('templates.mandatory')}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    channel('sms'),
    channel('cabinet'),
    {
      title: t('templates.columns.status'),
      key: 'status',
      render: (_, tpl) => (
        <Pill tone={tpl.enabled ? 'success' : 'neutral'}>
          {t(tpl.enabled ? 'templates.on' : 'templates.off')}
        </Pill>
      ),
    },
    ...(editable
      ? [
          {
            key: 'toggle',
            align: 'right' as const,
            render: (_: unknown, tpl: NotificationTemplate) =>
              !tpl.mandatory && (
                <Button
                  size="small"
                  danger={tpl.enabled}
                  loading={busy(tpl.event)}
                  onClick={() => update.mutate({ event: tpl.event, enabled: !tpl.enabled })}
                >
                  {t(tpl.enabled ? 'templates.turnOff' : 'templates.turnOn')}
                </Button>
              ),
          },
        ]
      : []),
  ];

  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<NotificationTemplate>
        rowKey="event"
        size="middle"
        columns={columns}
        dataSource={templates}
        pagination={false}
        scroll={{ x: 720 }}
        rowClassName={(tpl) => (tpl.event === selected ? 'ant-table-row-selected' : '')}
      />
    </Card>
  );
}

export function TemplatesTab() {
  const query = useQuery(dictionaryQueries.templates());
  const [{ event }, setFilters] = useUrlFilters({ event: '' });

  return (
    <QueryState query={query}>
      {(templates) => {
        const selected = templates.find((tpl) => tpl.event === event) ?? templates[0];
        return (
          <Flex vertical gap={16}>
            <ChannelMatrix
              templates={templates}
              selected={selected?.event}
              onSelect={(key) => setFilters({ event: key })}
            />
            {selected && (
              <TemplateEditor key={`${selected.event}-${selected.updatedAt}`} template={selected} />
            )}
          </Flex>
        );
      }}
    </QueryState>
  );
}
