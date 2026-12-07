import {
  CATEGORY_ACCEPTANCE,
  CATEGORY_INSTALLMENT,
  CATEGORY_RISKS,
  useAction,
  useLocalizedName,
  type CategoryAcceptance,
} from '@uzcard/ui';
import { Alert, Col, Form, Input, Row, Select, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { FormDrawer } from '@/shared/ui/FormDrawer';
import { dictionariesApi, dictionaryKeys } from '../api';
import type { CategoryGroupRow, CategoryRow, NewSubcategory } from '../types';

/** `null` — closed; `'new'` — create; a row — edit that subcategory. */
export type CategoryDrawerState = CategoryRow | 'new' | null;

interface Props {
  state: CategoryDrawerState;
  groups: CategoryGroupRow[];
  onClose: () => void;
}

function PolicyField<V extends string>({
  name,
  values,
  label,
}: {
  name: string;
  values: readonly V[];
  label: string;
}) {
  const { t } = useTranslation('ui');
  return (
    <Form.Item name={name} label={label}>
      <Select<V> options={values.map((v) => ({ value: v, label: t(`category.${name}.${v}` as never) }))} />
    </Form.Item>
  );
}

/** Usage warning when an administrator closes acceptance for a subcategory merchants already use. */
function ForbiddenWarning({ merchants }: { merchants: number }) {
  const { t } = useTranslation('dictionaries');
  const acceptance = Form.useWatch<CategoryAcceptance>('acceptance');
  if (acceptance !== 'forbidden' || merchants === 0) return null;
  return (
    <Alert
      type="warning"
      showIcon
      style={{ marginBottom: 16 }}
      title={t('categories.form.forbiddenInUse', { count: merchants })}
    />
  );
}

export function CategoryDrawer({ state, groups, onClose }: Props) {
  const { t } = useTranslation(['dictionaries', 'ui']);
  const localized = useLocalizedName();
  const editing = state !== null && state !== 'new' ? state : null;
  const invalidate = [dictionaryKeys.categories()];

  const create = useAction(dictionariesApi.addCategory, { invalidate, success: t('categories.added') });
  const update = useAction(dictionariesApi.updateCategory, { invalidate, success: t('categories.updated') });

  const submit = ({ group, slug, ...input }: NewSubcategory) => {
    const trimmed = {
      ...input,
      name: { ru: input.name.ru.trim(), uz: input.name.uz.trim() },
      examples: input.examples?.trim() ?? '',
    };
    if (editing) update.mutate({ key: editing.key, input: trimmed }, { onSuccess: onClose });
    else create.mutate({ ...trimmed, group, slug }, { onSuccess: onClose });
  };

  const required = { required: true, whitespace: true, message: t('ui:form.required') };

  return (
    <FormDrawer<NewSubcategory>
      open={state !== null}
      title={
        editing
          ? t('categories.form.editTitle', { code: editing.code, name: localized(editing.name) })
          : t('categories.form.createTitle')
      }
      submitText={editing ? t('ui:actions.save') : t('ui:actions.add')}
      loading={create.isPending || update.isPending}
      initialValues={
        editing ?? { group: groups[0]?.key, risk: 'low', acceptance: 'allowed', installment: 'full' }
      }
      onClose={onClose}
      onSubmit={submit}
    >
      {editing ? (
        <Form.Item label={t('categories.form.key')}>
          <Typography.Text code copyable>
            {editing.key}
          </Typography.Text>
        </Form.Item>
      ) : (
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="group" label={t('categories.form.group')} rules={[required]}>
              <Select
                showSearch={{ optionFilterProp: 'label' }}
                options={groups.map((g) => ({ value: g.key, label: `${g.code} · ${localized(g.name)}` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="slug"
              label={t('categories.form.slug')}
              extra={t('categories.form.slugHint')}
              rules={[required, { pattern: /^[a-z][a-z0-9_]*$/, message: t('categories.form.slugInvalid') }]}
            >
              <Input placeholder="coffee_shops" maxLength={40} />
            </Form.Item>
          </Col>
        </Row>
      )}

      <Form.Item name={['name', 'ru']} label={t('categories.form.nameRu')} rules={[required]}>
        <Input maxLength={80} />
      </Form.Item>
      <Form.Item name={['name', 'uz']} label={t('categories.form.nameUz')} rules={[required]}>
        <Input maxLength={80} />
      </Form.Item>
      <Row gutter={12}>
        <Col span={12}>
          <Form.Item
            name="mcc"
            label={t('categories.form.mcc')}
            rules={[required, { pattern: /^\d{4}$/, message: t('categories.form.mccInvalid') }]}
          >
            <Input inputMode="numeric" maxLength={4} className="mono" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <PolicyField name="risk" values={CATEGORY_RISKS} label={t('categories.form.risk')} />
        </Col>
        <Col span={12}>
          <PolicyField
            name="acceptance"
            values={CATEGORY_ACCEPTANCE}
            label={t('categories.form.acceptance')}
          />
        </Col>
        <Col span={12}>
          <PolicyField
            name="installment"
            values={CATEGORY_INSTALLMENT}
            label={t('categories.form.installment')}
          />
        </Col>
      </Row>
      <ForbiddenWarning merchants={editing?.merchants ?? 0} />

      <Form.Item name="examples" label={t('categories.form.examples')}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} maxLength={200} />
      </Form.Item>
    </FormDrawer>
  );
}
