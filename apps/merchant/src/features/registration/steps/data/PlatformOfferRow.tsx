import { FilePdfOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { describeError, formatDate, languageConfig } from '@uzcard/ui';
import { Button, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { platformOfferUrl, registrationQueries } from '../../api';
import styles from '../../registration.module.css';

/** The platform offer in force: its version and its text as a PDF in the interface language. */
export function PlatformOfferRow() {
  const { t, i18n } = useTranslation(['registration', 'common']);
  const offer = useQuery(registrationQueries.platformOffer());
  const failed = offer.isError && !offer.data;

  return (
    <div className={styles.offer}>
      <Flex justify="space-between" align="center" gap={8}>
        <div>
          <Typography.Text strong>{t('common:offerDocument.platform')}</Typography.Text>
          <div className={styles.hint}>{t('offers.summary')}</div>
          {offer.data && (
            <div className={styles.hint}>
              {t('offers.version', {
                version: offer.data.version,
                date: formatDate(offer.data.effectiveFrom),
              })}
            </div>
          )}
        </div>
        {failed ? (
          <Button type="link" size="small" loading={offer.isFetching} onClick={() => void offer.refetch()}>
            {t('offers.retry')}
          </Button>
        ) : offer.data ? (
          <Button
            type="link"
            size="small"
            icon={<FilePdfOutlined />}
            href={platformOfferUrl(offer.data, languageConfig(i18n.language).code)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('offers.read')}
          </Button>
        ) : (
          <Button type="link" size="small" loading disabled>
            {t('offers.read')}
          </Button>
        )}
      </Flex>
      {failed && (
        <Typography.Text type="danger" className={styles.offerError} role="alert">
          {describeError(offer.error)}
        </Typography.Text>
      )}
    </div>
  );
}
