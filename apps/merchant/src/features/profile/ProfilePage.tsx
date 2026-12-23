import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeError, feedback, formatInn, KeyValue, PageHeader, QueryState } from '@uzcard/ui';
import { Button, Card, Col, Flex, Form, Input, Row, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { cabinetPath } from '@/app/sections';
import { CategorySelect } from '@/shared/categories/CategorySelect';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import {
  conflictOf,
  profileApi,
  profileKeys,
  profileQueries,
  type CategoryConflict,
  type MerchantProfile,
  type ProfileInput,
} from './api';
import { AppPreview } from './components/AppPreview';
import { CategoryConflictModal, CategoryConflictNotice } from './components/CategoryConflict';
import { LogoField } from './components/LogoField';

const SITE = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i;

function CardForm({ profile }: { profile: MerchantProfile }) {
  const { t } = useTranslation(['profile', 'ui']);
  const merchantId = useMerchantId();
  const { access } = useSession();
  const editable = access.has('profile');

  const queryClient = useQueryClient();
  const [form] = Form.useForm<ProfileInput>();
  const category = Form.useWatch('category', form);
  const check = useQuery({
    ...profileQueries.categoryConflict(merchantId, category ?? ''),
    enabled: editable && !!category && category !== profile.category,
  });
  /** Waits for the owner to agree with what the new category stops. */
  const [asking, setAsking] = useState<{ input: ProfileInput; conflict: CategoryConflict } | null>(null);

  const save = useMutation({
    meta: { silent: true },
    mutationFn: ({ input, confirmed }: { input: ProfileInput; confirmed?: true }) =>
      profileApi.update(merchantId, { ...input, confirmInstallmentConflict: confirmed }),
    onSuccess: async () => {
      setAsking(null);
      feedback.success(t('toast.saved'));
      await Promise.all(
        // the category also decides which products and terms can be connected
        [profileKeys.profile(merchantId), ['products', merchantId], ['category-conflict', merchantId]].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: (error, { input }) => {
      const conflict = conflictOf(error);
      if (conflict) setAsking({ input, conflict });
      else feedback.error(describeError(error));
    },
  });

  const submit = (values: ProfileInput) => {
    const input = { ...values, site: values.site || null, email: values.email || null };
    const conflict = input.category === profile.category ? null : check.data;
    if (conflict) setAsking({ input, conflict });
    else save.mutate({ input });
  };

  return (
    <Card title={t('card.title')}>
      <Form<ProfileInput>
        form={form}
        layout="vertical"
        requiredMark={false}
        disabled={!editable}
        initialValues={{
          tradeName: profile.tradeName,
          category: profile.category,
          site: profile.site,
          email: profile.email,
        }}
        onFinish={submit}
      >
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="tradeName"
              label={t('card.tradeName')}
              rules={[{ required: true, whitespace: true, message: t('ui:form.required') }]}
            >
              <Input maxLength={60} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="category" label={t('card.category')}>
              <CategorySelect />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="site"
              label={t('card.site')}
              rules={[{ pattern: SITE, message: t('card.siteInvalid') }]}
            >
              <Input placeholder="example.uz" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="email"
              label={t('card.email')}
              rules={[{ type: 'email', message: t('ui:form.emailInvalid') }]}
            >
              <Input placeholder="name@company.uz" />
            </Form.Item>
          </Col>
        </Row>
        {check.data && category !== profile.category && <CategoryConflictNotice conflict={check.data} />}
        {editable && (
          <Button type="primary" htmlType="submit" loading={save.isPending}>
            {t('ui:actions.save')}
          </Button>
        )}
      </Form>
      <CategoryConflictModal
        conflict={asking?.conflict ?? null}
        loading={save.isPending}
        onClose={() => setAsking(null)}
        onConfirm={() => asking && save.mutate({ input: asking.input, confirmed: true })}
      />
    </Card>
  );
}

/** What the registration took from the key; it is not edited in the cabinet. */
function RequisitesCard({ profile }: { profile: MerchantProfile }) {
  const { t } = useTranslation(['profile', 'common']);
  const { membership, taxIdType } = useSession();

  return (
    <Card title={t('requisites.title')}>
      <KeyValue
        items={[
          { key: 'name', label: t('requisites.name'), value: profile.legalName },
          { key: 'form', label: t('requisites.form'), value: t(`requisites.kind.${taxIdType}`) },
          {
            key: 'taxId',
            label: t(`common:taxId.${taxIdType}`),
            value: <span className="mono">{formatInn(membership?.inn ?? '')}</span>,
          },
        ]}
      />
    </Card>
  );
}

function ProfileView({ profile }: { profile: MerchantProfile }) {
  const { t } = useTranslation('profile');
  const navigate = useNavigate();
  const { me } = useSession();

  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={15}>
        <Flex vertical gap={16}>
          <RequisitesCard profile={profile} />
          <CardForm profile={profile} />
          <Card
            title={t('logo.title')}
            extra={<StatusBadge group="moderation" value={profile.logo.status} />}
          >
            <LogoField profile={profile} />
          </Card>
        </Flex>
      </Col>
      <Col xs={24} xl={9}>
        <Flex vertical gap={16}>
          <AppPreview profile={profile} />
          <Card title={t('security.title')}>
            <Flex vertical gap={8} align="start">
              <Typography.Text>
                {t('security.twoFactor')}: <b>{t(me?.twoFactor ? 'security.on' : 'security.off')}</b>
              </Typography.Text>
              <Button onClick={() => void navigate(cabinetPath('account'))}>{t('security.configure')}</Button>
            </Flex>
          </Card>
        </Flex>
      </Col>
    </Row>
  );
}

export function ProfilePage() {
  const { t } = useTranslation('profile');
  const merchantId = useMerchantId();
  const query = useQuery(profileQueries.profile(merchantId));

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <QueryState query={query}>{(profile) => <ProfileView profile={profile} />}</QueryState>
    </div>
  );
}
