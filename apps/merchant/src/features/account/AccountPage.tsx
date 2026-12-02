import { PageHeader } from '@uzcard/ui';
import { Col, Row } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/shared/session/useSession';
import { PasswordCard } from './PasswordCard';
import { ProfileCard } from './ProfileCard';
import { SessionsCard } from './SessionsCard';
import { TwoFactorCard } from './TwoFactorCard';

export function AccountPage() {
  const { t } = useTranslation('account');
  const { me } = useSession();
  if (!me) return null;

  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <ProfileCard me={me} />
        </Col>
        <Col xs={24} xl={12}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <TwoFactorCard me={me} />
            </Col>
            <Col span={24}>
              <PasswordCard />
            </Col>
          </Row>
        </Col>
        <Col span={24}>
          <SessionsCard />
        </Col>
      </Row>
    </div>
  );
}
