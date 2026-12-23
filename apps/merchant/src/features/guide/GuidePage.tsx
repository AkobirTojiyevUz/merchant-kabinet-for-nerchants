import { FilePdfOutlined, PhoneOutlined } from '@ant-design/icons';
import { LANGUAGES, PageHeader } from '@uzcard/ui';
import { Alert, Button, Card, Col, Flex, Row, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { materialUrl } from '@/features/merchandising/api';
import { downloadFile } from '@/shared/api';
import { useSession } from '@/shared/session/useSession';
import styles from './Guide.module.css';

const STEPS = ['card', 'islamic', 'qr', 'refund'] as const;

/** Short how-to for branch cashiers: selling in installments and refunds on the terminal. */
export function GuidePage() {
  const { t } = useTranslation('guide');
  const { merchant, membership } = useSession();

  return (
    <div className="page">
      <PageHeader
        title={t('title')}
        description={membership?.scopeLabel ? t('subtitle', { branch: membership.scopeLabel }) : undefined}
        extra={LANGUAGES.map((lang) => (
          <Button
            key={lang.code}
            icon={<FilePdfOutlined />}
            onClick={() =>
              void downloadFile(materialUrl('cashierGuide'), `cashier-guide-${lang.code}.pdf`, {
                lang: lang.code,
              })
            }
          >
            {t('download', { lang: lang.label })}
          </Button>
        ))}
      />
      <Row gutter={[16, 16]}>
        {STEPS.map((step, i) => (
          <Col xs={24} md={12} key={step}>
            <Card style={{ height: '100%' }}>
              <Flex gap={12} align="start">
                <span className={styles.number}>{i + 1}</span>
                <Flex vertical gap={4}>
                  <Typography.Text strong>{t(`steps.${step}.title`)}</Typography.Text>
                  <Typography.Text type="secondary">{t(`steps.${step}.text`)}</Typography.Text>
                </Flex>
              </Flex>
            </Card>
          </Col>
        ))}
      </Row>
      <Alert type="warning" showIcon title={t('refundNote')} />
      {merchant && (
        <Card>
          <Flex gap={8} align="center" wrap>
            <PhoneOutlined />
            <Typography.Text>
              {t('help', {
                phone: merchant.support.phone,
                hours: merchant.support.hours,
                telegram: merchant.support.telegram,
              })}
            </Typography.Text>
          </Flex>
        </Card>
      )}
    </div>
  );
}
