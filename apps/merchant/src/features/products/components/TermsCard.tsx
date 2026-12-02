import { Card, Descriptions, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ProductInfo } from '../types';

/** «Условия · действуют для всех терминалов» — read from the product catalog. */
export function TermsCard({ info }: { info: ProductInfo }) {
  const { t } = useTranslation('products');
  const join = (terms: number[]) => terms.join(', ');

  const ways = [
    { key: 'card', terms: info.posTerms },
    { key: 'qr', terms: info.qrTerms },
  ].filter((w) => w.terms.length);

  return (
    <Card title={t('terms.title')}>
      <Descriptions
        column={1}
        size="small"
        items={[
          {
            key: 'rate',
            label: t('terms.rate'),
            children: (
              <b>
                {info.ratePercent === null
                  ? t('terms.rateNone')
                  : t('terms.rateValue', { rate: info.ratePercent })}
              </b>
            ),
          },
          { key: 'payout', label: t('terms.payout'), children: <b>{t('terms.payoutValue')}</b> },
          {
            key: 'buyer',
            label: t('terms.buyerTerms'),
            children: <b>{t('terms.buyerTermsValue', { terms: join(info.terms) })}</b>,
          },
        ]}
      />
      {info.code === 'uzcard' && (
        <Flex vertical gap={8} style={{ marginTop: 12 }}>
          <Typography.Text strong>{t('terms.howPays')}</Typography.Text>
          {ways.map((w) => (
            <div key={w.key}>
              <Typography.Text strong>{t(`terms.${w.key as 'card' | 'qr'}`)}</Typography.Text>
              <div className="muted">
                {t(`terms.${w.key as 'card' | 'qr'}Text`, { terms: join(w.terms) })}
              </div>
            </div>
          ))}
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {t('terms.sameForMerchant')}
          </Typography.Text>
        </Flex>
      )}
    </Card>
  );
}
