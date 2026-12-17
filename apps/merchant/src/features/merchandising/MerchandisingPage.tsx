import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { LANGUAGES, PageHeader } from '@uzcard/ui';
import { Button, Card, Col, Flex, Row, Skeleton, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { downloadFile } from '@/shared/api';
import { ComingSoon } from '@/shared/ui/ComingSoon';
import { useComingSoonPreview } from '@/shared/ui/comingSoonPreview';
import { materialUrl, merchandisingQueries, type Material } from './api';
import styles from './Merchandising.module.css';

const TIPS = ['entrance', 'cashDesk', 'plate', 'leaflet'] as const;

/** Print-ready PDFs for the point of sale, each in every interface language. */
function Materials() {
  const { t } = useTranslation('merchandising');
  const preview = useComingSoonPreview();
  const materials = useQuery({ ...merchandisingQueries.materials(), enabled: !preview });

  const download = (m: Material, lang: string) =>
    void downloadFile(materialUrl(m.id), `${m.id}-${lang}.pdf`, { lang });

  return (
    <Card title={t('materials.title')}>
      {materials.isPending ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : (
        <Flex vertical>
          {materials.data?.map((m) => (
            <Flex key={m.id} align="center" justify="space-between" gap={12} wrap className={styles.material}>
              <Flex vertical>
                <Typography.Text>{t(`materials.items.${m.id}`)}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {m.format}
                </Typography.Text>
              </Flex>
              <Flex gap={8} wrap>
                {LANGUAGES.map((lang) => (
                  <Button
                    key={lang.code}
                    size="small"
                    icon={<FilePdfOutlined />}
                    onClick={() => download(m, lang.code)}
                  >
                    {lang.label}
                  </Button>
                ))}
              </Flex>
            </Flex>
          ))}
        </Flex>
      )}
    </Card>
  );
}

/** «Мерчендайзинг»: stickers, plates and leaflets for the point, with placement tips; not launched yet. */
export function MerchandisingPage() {
  const { t } = useTranslation('merchandising');
  return (
    <div className="page">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <ComingSoon>
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} xl={15}>
            <Materials />
          </Col>
          <Col xs={24} xl={9}>
            <Card title={t('tips.title')}>
              <Flex vertical gap={12}>
                {TIPS.map((tip, i) => (
                  <Flex key={tip} gap={10} align="flex-start">
                    <span className={styles.number} aria-hidden>
                      {i + 1}
                    </span>
                    <div>
                      <Typography.Text strong>{t(`tips.${tip}.title`)}</Typography.Text>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {t(`tips.${tip}.text`)}
                      </div>
                    </div>
                  </Flex>
                ))}
              </Flex>
            </Card>
          </Col>
        </Row>
      </ComingSoon>
    </div>
  );
}
