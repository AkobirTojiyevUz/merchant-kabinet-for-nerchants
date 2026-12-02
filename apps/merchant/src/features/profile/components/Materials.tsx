import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { LANGUAGES } from '@uzcard/ui';
import { Button, Card, Flex, List, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { downloadFile } from '@/shared/api';
import { materialUrl, profileQueries, type Material } from '../api';

/** Print-ready PDFs for the point of sale, each in every interface language. */
export function Materials() {
  const { t } = useTranslation('profile');
  const materials = useQuery(profileQueries.materials());

  const download = (m: Material, lang: string) =>
    void downloadFile(materialUrl(m.id), `${m.id}-${lang}.pdf`, { lang });

  return (
    <Card title={t('materials.title')}>
      <List<Material>
        loading={materials.isPending}
        dataSource={materials.data}
        renderItem={(m) => (
          <List.Item
            actions={LANGUAGES.map((lang) => (
              <Button
                key={lang.code}
                size="small"
                icon={<FilePdfOutlined />}
                onClick={() => download(m, lang.code)}
              >
                {lang.label}
              </Button>
            ))}
          >
            <Flex vertical>
              <Typography.Text>{t(`materials.items.${m.id}`)}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {m.format}
              </Typography.Text>
            </Flex>
          </List.Item>
        )}
      />
    </Card>
  );
}
