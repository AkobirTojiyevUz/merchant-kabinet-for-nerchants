import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Flex, Form, Input, Menu, Row, Tag, Typography } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { dictionariesApi, dictionaryKeys, dictionaryQueries } from '../api';
import type { LocalizedText, NotificationTemplate } from '../types';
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

export function TemplatesTab() {
  const { t } = useTranslation(['dictionaries', 'ui']);
  const query = useQuery(dictionaryQueries.templates());
  const [{ event }, setFilters] = useUrlFilters({ event: '' });

  return (
    <QueryState query={query}>
      {(templates) => {
        const selected = templates.find((tpl) => tpl.event === event) ?? templates[0];
        return (
          <Row gutter={[16, 16]} align="top">
            <Col xs={24} lg={8}>
              <Card styles={{ body: { padding: 8 } }}>
                <Menu
                  mode="inline"
                  style={{ borderInlineEnd: 0 }}
                  selectedKeys={selected ? [selected.event] : []}
                  onClick={({ key }) => setFilters({ event: key })}
                  items={templates.map((tpl) => ({
                    key: tpl.event,
                    label: t(`templates.events.${tpl.event}`),
                  }))}
                />
              </Card>
            </Col>
            <Col xs={24} lg={16}>
              {selected && (
                <TemplateEditor key={`${selected.event}-${selected.updatedAt}`} template={selected} />
              )}
            </Col>
          </Row>
        );
      }}
    </QueryState>
  );
}
