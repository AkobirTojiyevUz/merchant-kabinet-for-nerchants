import { useQuery } from '@tanstack/react-query';
import { PageHeader, QueryState } from '@uzcard/ui';
import { Alert, Button, Col, Flex, Row } from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { homeQueries } from './api';
import { LaunchChecklist } from './components/LaunchChecklist';
import { LoyaltyTeaser } from './components/LoyaltyTeaser';
import { OverviewCards } from './components/OverviewCards';
import { SetupModal } from './components/SetupModal';

const greetingKey = () => {
  const hour = dayjs().hour();
  return hour < 12 ? 'greeting.morning' : hour < 18 ? 'greeting.day' : 'greeting.evening';
};

export function HomePage() {
  const { t } = useTranslation('home');
  const navigate = useNavigate();
  const merchantId = useMerchantId();
  const { me, membership, merchant, access, taxIdType } = useSession();
  const overview = useQuery(homeQueries.overview(merchantId));
  const firstName = me?.fullName.split(/\s+/)[1] ?? me?.shortName ?? '';

  return (
    <div className="page">
      <PageHeader
        title={t(greetingKey(), { name: firstName })}
        description={
          overview.data &&
          [
            membership?.legalName,
            t('summary.terminals', { count: overview.data.terminals.total }),
            t('summary.branches', { count: overview.data.branches }),
          ].join(' · ')
        }
      />

      <QueryState query={overview} skeletonRows={4}>
        {(data) => (
          <Flex vertical gap={16}>
            {access.isOwner && merchant?.status !== 'blocked' && data.newTerminals > 0 && (
              <Alert
                type="info"
                showIcon
                title={t('newTerminals.title', { count: data.newTerminals })}
                description={t('newTerminals.body', { context: taxIdType })}
                action={
                  <Button size="small" onClick={() => void navigate('/cabinet/terminals?new=1')}>
                    {t('newTerminals.cta')}
                  </Button>
                }
              />
            )}
            <OverviewCards overview={data} />
            <Row gutter={[16, 16]}>
              <Col xs={24} xxl={17}>
                {access.has('ops') && <LoyaltyTeaser />}
              </Col>
              <Col xs={24} xxl={7}>
                <LaunchChecklist items={data.checklist} />
              </Col>
            </Row>
          </Flex>
        )}
      </QueryState>

      <SetupModal />
    </div>
  );
}
