import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { ConfirmButton, QueryState, useAction } from '@uzcard/ui';
import { Alert, Button, Card, Checkbox, Col, Flex, Form, Input, Row, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMerchantId } from '@/shared/session/useSession';
import { PERMISSIONS, type Permission } from '@/shared/types/domain';
import { staffApi, staffKeys, staffQueries, type Role, type RoleInput } from '../api';
import { useRoleName } from '../useRoleName';
import styles from './RolesTab.module.css';

type Draft = { id: string | null; base: RoleInput };

const NEW_ROLE: Permission[] = ['termView', 'ops'];

function RoleEditor({
  draft,
  role,
  onSaved,
  onDeleted,
  onClone,
}: {
  draft: Draft;
  role: Role | null;
  onSaved: (role: Role) => void;
  onDeleted: () => void;
  onClone: (role: Role) => void;
}) {
  const { t } = useTranslation(['staff', 'ui']);
  const merchantId = useMerchantId();
  const roleName = useRoleName();
  const [form] = Form.useForm<RoleInput>();
  const readOnly = !!role?.system;
  const invalidate = [staffKeys.all(merchantId)];

  const save = useAction(
    (input: RoleInput) =>
      draft.id ? staffApi.updateRole(merchantId, draft.id, input) : staffApi.createRole(merchantId, input),
    { invalidate, success: t('toast.roleSaved') },
  );
  const remove = useAction(() => staffApi.deleteRole(merchantId, draft.id!), {
    invalidate,
    success: t('toast.roleDeleted'),
  });

  return (
    <Card title={role ? roleName(role) : t('roles.newTitle')}>
      {readOnly && (
        <Alert
          type="info"
          title={t('roles.systemNote')}
          action={
            <Button size="small" onClick={() => onClone(role)}>
              {t('roles.clone')}
            </Button>
          }
          style={{ marginBottom: 16 }}
        />
      )}
      <Form<RoleInput>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={draft.base}
        disabled={readOnly}
        onFinish={(input) => save.mutate({ ...input, name: input.name.trim() }, { onSuccess: onSaved })}
      >
        <Form.Item
          name="name"
          label={t('roles.name')}
          rules={[{ required: true, whitespace: true, message: t('roles.nameRequired') }]}
        >
          <Input maxLength={40} />
        </Form.Item>
        <Form.Item
          name="permissions"
          label={t('roles.can')}
          rules={[{ required: true, type: 'array', min: 1, message: t('roles.permissionsRequired') }]}
        >
          <Checkbox.Group
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            options={PERMISSIONS.map((p) => ({ value: p, label: t(`permission.${p}`) }))}
          />
        </Form.Item>
      </Form>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
        {t('roles.ownerOnly')}
      </Typography.Paragraph>
      {!readOnly && (
        <Flex gap={8}>
          <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
            {t('ui:actions.save')}
          </Button>
          {role && (
            <ConfirmButton
              danger
              confirm={t('roles.deleteConfirm')}
              disabled={role.members > 0}
              title={role.members > 0 ? t('roles.inUse') : undefined}
              loading={remove.isPending}
              onConfirm={() => remove.mutate(undefined, { onSuccess: onDeleted })}
            >
              {t('ui:actions.delete')}
            </ConfirmButton>
          )}
        </Flex>
      )}
    </Card>
  );
}

function RolesView({ roles }: { roles: Role[] }) {
  const { t } = useTranslation('staff');
  const roleName = useRoleName();
  const [draft, setDraft] = useState<Draft>(() => {
    const first = roles.find((r) => r.system !== 'owner')!;
    return { id: first.id, base: { name: roleName(first), permissions: first.permissions } };
  });

  const select = (role: Role) =>
    setDraft({ id: role.id, base: { name: roleName(role), permissions: role.permissions } });
  const caption = (role: Role) =>
    role.system === 'owner'
      ? t('roles.ownerCaption')
      : role.system
        ? t('roles.systemCaption', { count: role.members })
        : t('roles.customCaption', { actions: role.permissions.length, count: role.members });

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} lg={9}>
        <Card styles={{ body: { padding: 8 } }}>
          <Flex vertical gap={4}>
            {roles.map((role) => (
              <button
                key={role.id}
                type="button"
                className={`${styles.item} ${draft.id === role.id ? styles.active : ''}`}
                disabled={role.system === 'owner'}
                onClick={() => select(role)}
              >
                <span className={styles.name}>{roleName(role)}</span>
                <span className={styles.caption}>{caption(role)}</span>
              </button>
            ))}
            <Button
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() =>
                setDraft({ id: null, base: { name: t('roles.newDefault'), permissions: NEW_ROLE } })
              }
            >
              {t('roles.new')}
            </Button>
          </Flex>
        </Card>
      </Col>
      <Col xs={24} lg={15}>
        <RoleEditor
          key={draft.id ?? `new-${draft.base.name}`}
          draft={draft}
          role={roles.find((r) => r.id === draft.id) ?? null}
          onSaved={select}
          onDeleted={() => select(roles.find((r) => r.system === 'manager')!)}
          onClone={(role) =>
            setDraft({
              id: null,
              base: { name: t('roles.cloneName', { name: roleName(role) }), permissions: role.permissions },
            })
          }
        />
      </Col>
    </Row>
  );
}

export function RolesTab() {
  const merchantId = useMerchantId();
  const roles = useQuery(staffQueries.roles(merchantId));
  return <QueryState query={roles}>{(data) => <RolesView roles={data} />}</QueryState>;
}
