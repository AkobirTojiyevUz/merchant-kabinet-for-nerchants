import { EditOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { formatDate, formatPhone, useAction } from '@uzcard/ui';
import { Button, Card, Descriptions, Flex, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sessionKeys, useSession } from '@/shared/session/useSession';
import type { Me } from '@/shared/types/domain';
import { accountApi, sessionsQuery } from './api';

function EmailEditor({ me, onDone }: { me: Me; onDone: () => void }) {
  const { t } = useTranslation(['account', 'ui']);
  const save = useAction((email: string) => accountApi.updateEmail(email.trim() || null), {
    invalidate: [sessionKeys.me],
    success: t('profile.emailSaved'),
  });

  return (
    <Form
      layout="inline"
      initialValues={{ email: me.email ?? '' }}
      onFinish={({ email }: { email: string }) => save.mutate(email, { onSuccess: onDone })}
    >
      <Form.Item
        name="email"
        rules={[{ type: 'email', message: t('ui:form.emailInvalid') }]}
        style={{ flex: 1, minWidth: 200 }}
      >
        <Input placeholder={t('profile.emailPlaceholder')} autoComplete="email" autoFocus />
      </Form.Item>
      <Flex gap={8}>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          {t('ui:actions.save')}
        </Button>
        <Button onClick={onDone}>{t('ui:actions.cancel')}</Button>
      </Flex>
    </Form>
  );
}

export function ProfileCard({ me }: { me: Me }) {
  const { t } = useTranslation(['account', 'common']);
  const { membership } = useSession();
  const { data } = useQuery(sessionsQuery);
  const [editing, setEditing] = useState(false);

  const role = membership?.systemRole
    ? t(`common:role.${membership.systemRole}`)
    : (membership?.roleName ?? '—');
  const lastLogin = data?.lastLogin;

  return (
    <Card title={t('profile.title')}>
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'name', label: t('profile.fullName'), children: me.fullName },
          { key: 'role', label: t('profile.role'), children: role },
          { key: 'login', label: t('profile.login'), children: me.login },
          { key: 'phone', label: t('profile.phone'), children: me.phone ? formatPhone(me.phone) : (me.phoneMasked ?? '—') },
          {
            key: 'email',
            label: t('profile.email'),
            children: editing ? (
              <EmailEditor me={me} onDone={() => setEditing(false)} />
            ) : (
              <Flex align="center" gap={8}>
                {me.email ?? '—'}
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  aria-label={t('profile.editEmail')}
                  onClick={() => setEditing(true)}
                />
              </Flex>
            ),
          },
          {
            key: 'last',
            label: t('profile.lastLogin'),
            children: lastLogin
              ? t('profile.lastLoginValue', {
                  date: formatDate(lastLogin.at, 'dateTime'),
                  city: lastLogin.city,
                })
              : '—',
          },
        ]}
      />
      <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0', fontSize: 13 }}>
        {t('profile.note')}
      </Typography.Paragraph>
    </Card>
  );
}
