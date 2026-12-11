import { Alert, Button, Card, Col, Descriptions, Flex, Row, Steps, Typography } from 'antd';
import { CategoryPolicy, formatDate, formatInn, formatPhone, useAction, useLocalizedName } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';
import { merchantsApi } from '../api';
import { MERCHANT_STAGES, type MerchantStage, type MerchantWithCategory } from '../types';

/** Steps after which the merchant cannot move on without help. */
const STUCK_STAGES = ['registered', 'branch_added', 'terminals_attached'] as const;
type StuckStage = (typeof STUCK_STAGES)[number];
const isStuckStage = (stage: MerchantStage): stage is StuckStage =>
  (STUCK_STAGES as readonly MerchantStage[]).includes(stage);

function RegistrationCard({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation(['merchants', 'common']);
  const localized = useLocalizedName();
  const { subcategory, categoryName } = merchant;

  return (
    <Card title={t('detail.registration')}>
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'legal', label: t('detail.legalName'), children: merchant.name },
          { key: 'brand', label: t('detail.brand'), children: merchant.brand },
          {
            key: 'category',
            label: t('detail.category'),
            children: categoryName ? localized(categoryName.group) : '—',
          },
          {
            key: 'subcategory',
            label: t('detail.subcategory'),
            children: subcategory ? (
              <Flex gap={6} wrap align="center">
                <span>{`${localized(subcategory.name)} · MCC ${subcategory.mcc}`}</span>
                {subcategory.acceptance !== 'allowed' && (
                  <CategoryPolicy kind="acceptance" value={subcategory.acceptance} />
                )}
              </Flex>
            ) : (
              '—'
            ),
          },
          {
            key: 'inn',
            label: t('detail.inn'),
            children: <span className="mono">{formatInn(merchant.inn)}</span>,
          },
          { key: 'director', label: t('detail.director'), children: merchant.director },
          {
            key: 'phone',
            label: t('detail.phone'),
            children: `${formatPhone(merchant.phone)} · ${t('detail.phoneConfirmed')}`,
          },
          { key: 'email', label: t('detail.email'), children: merchant.email },
          {
            key: 'login',
            label: t('detail.ownerLogin'),
            children: <span className="mono">{merchant.ownerLogin}</span>,
          },
          { key: 'region', label: t('detail.region'), children: t(`common:region.${merchant.region}`) },
          {
            key: 'registered',
            label: t('detail.registered'),
            children: t('detail.registeredValue', { date: formatDate(merchant.registeredAt) }),
          },
        ]}
      />
      <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12, fontSize: 12 }}>
        {t('detail.registrationNote')}
      </Typography.Text>
    </Card>
  );
}

function JourneyCard({ merchant }: { merchant: MerchantWithCategory }) {
  const { t } = useTranslation('merchants');
  const { can } = useAuth();
  const remind = useAction(merchantsApi.remind, { success: t('detail.reminded') });
  const current = MERCHANT_STAGES.indexOf(merchant.stage);
  const stage = merchant.stage;
  const stuck = isStuckStage(stage) && merchant.status === 'active';

  return (
    <Card title={t('detail.journey.title')}>
      <Steps
        orientation="vertical"
        size="small"
        current={current}
        items={MERCHANT_STAGES.map((stage, i) => ({
          title: t(`detail.journey.${stage}`),
          content: merchant.journey[stage] ? formatDate(merchant.journey[stage]) : undefined,
          status: i <= current ? 'finish' : 'wait',
        }))}
      />
      {stuck && (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 8 }}
          title={t(`detail.stuck.${stage}`)}
          action={
            can('merchants.manage') && (
              <Button size="small" loading={remind.isPending} onClick={() => remind.mutate(merchant.id)}>
                {t('detail.remind')}
              </Button>
            )
          }
        />
      )}
    </Card>
  );
}

export function OverviewTab({ merchant }: { merchant: MerchantWithCategory }) {
  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} xl={14}>
        <RegistrationCard merchant={merchant} />
      </Col>
      <Col xs={24} xl={10}>
        <JourneyCard merchant={merchant} />
      </Col>
    </Row>
  );
}
