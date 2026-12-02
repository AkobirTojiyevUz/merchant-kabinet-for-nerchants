import { useQuery } from '@tanstack/react-query';
import { isCompletePhone, PhoneInput, useAction } from '@uzcard/ui';
import { Alert, Button, Checkbox, Drawer, Flex, Form, Input, Radio, Segmented, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { branchQueries } from '@/features/branches/api';
import { useMerchantId } from '@/shared/session/useSession';
import { Pill } from '@/shared/ui/StatusBadge';
import { staffApi, staffKeys, staffQueries, type Member, type MemberInput } from '../api';
import { useRoleName } from '../useRoleName';

interface Values {
  phone: string;
  name: string;
  roleId: string;
  scopeMode: 'all' | 'selected';
  branchIds: string[];
  cashierBranch?: string;
}

const toValues = (member: Member | null, defaultRole: string): Values => ({
  phone: member?.phone ? `+${member.phone}` : '+998 ',
  name: member?.name ?? '',
  roleId: member?.roleId ?? defaultRole,
  scopeMode: member && member.scope !== 'all' ? 'selected' : 'all',
  branchIds: member && member.scope !== 'all' ? member.scope : [],
  cashierBranch: member && member.scope !== 'all' ? member.scope[0] : undefined,
});

/** Invite a new employee or change role and scope of an existing one. */
export function MemberDrawer({
  member,
  open,
  onClose,
}: {
  member: Member | null;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation(['staff', 'ui']);
  const merchantId = useMerchantId();
  const roleName = useRoleName();
  const roles = useQuery(staffQueries.roles(merchantId));
  const branches = useQuery(branchQueries.list(merchantId, { filter: 'all' }));
  const [form] = Form.useForm<Values>();
  const roleId = Form.useWatch('roleId', form);
  const scopeMode = Form.useWatch('scopeMode', form);

  const assignable = (roles.data ?? []).filter((r) => r.system !== 'owner');
  const cashierRole = assignable.find((r) => r.system === 'cashier');
  const isCashier = roleId === cashierRole?.id;
  const branchOptions = (branches.data?.items ?? []).map((b) => ({ value: b.id, label: b.name }));

  const save = useAction(
    (input: MemberInput) =>
      member ? staffApi.update(merchantId, member.id, input) : staffApi.invite(merchantId, input),
    { invalidate: [staffKeys.all(merchantId)], success: member ? t('toast.updated') : t('toast.invited') },
  );

  const submit = (v: Values) => {
    const scope = isCashier ? [v.cashierBranch!] : v.scopeMode === 'all' ? 'all' : v.branchIds;
    save.mutate({ name: v.name.trim(), phone: v.phone, roleId: v.roleId, scope }, { onSuccess: onClose });
  };

  return (
    <Drawer
      open={open}
      size={520}
      title={member ? t('drawer.editTitle') : t('drawer.inviteTitle')}
      onClose={onClose}
      destroyOnHidden
      footer={
        <Flex justify="end" gap={8}>
          <Button onClick={onClose}>{t('ui:actions.cancel')}</Button>
          <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
            {member ? t('ui:actions.save') : t('drawer.send')}
          </Button>
        </Flex>
      }
    >
      {roles.data && (
        <Form<Values>
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={toValues(member, cashierRole?.id ?? '')}
          onFinish={submit}
        >
          <Form.Item
            name="phone"
            label={t('ui:form.phone')}
            rules={[
              {
                validator: (_, v: string) =>
                  isCompletePhone(v ?? '')
                    ? Promise.resolve()
                    : Promise.reject(new Error(t('drawer.phoneIncomplete'))),
              },
            ]}
          >
            <PhoneInput disabled={!!member} />
          </Form.Item>
          <Form.Item
            name="name"
            label={t('drawer.name')}
            rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
          >
            <Input placeholder={t('drawer.namePlaceholder')} maxLength={60} />
          </Form.Item>

          <Form.Item name="roleId" label={t('drawer.role')}>
            <Radio.Group style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {assignable.map((r) => (
                <Radio key={r.id} value={r.id}>
                  <Flex gap={8} align="center">
                    {roleName(r)}
                    {!r.system && (
                      <Pill tone="neutral" plain>
                        {t('roles.custom')}
                      </Pill>
                    )}
                  </Flex>
                </Radio>
              ))}
            </Radio.Group>
          </Form.Item>

          {isCashier ? (
            <>
              <Alert type="info" title={t('drawer.cashierNote')} style={{ marginBottom: 12 }} />
              <Form.Item
                name="cashierBranch"
                label={t('drawer.scope')}
                rules={[{ required: true, message: t('drawer.pickBranch') }]}
              >
                <Radio.Group
                  options={branchOptions}
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item name="scopeMode" label={t('drawer.scope')}>
                <Segmented
                  options={[
                    { value: 'all', label: t('scope.all') },
                    { value: 'selected', label: t('scope.selected') },
                  ]}
                />
              </Form.Item>
              {scopeMode === 'selected' && (
                <Form.Item
                  name="branchIds"
                  rules={[{ type: 'array', min: 1, message: t('drawer.pickBranch') }]}
                >
                  <Checkbox.Group
                    options={branchOptions}
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  />
                </Form.Item>
              )}
            </>
          )}

          {!member && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {t('drawer.linkNote')}
            </Typography.Text>
          )}
        </Form>
      )}
    </Drawer>
  );
}
