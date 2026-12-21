import { RightOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Flex, Modal, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../products.module.css';
import type { InstallmentProduct } from '@/shared/types/domain';
import type { ProductInfo } from '../types';

/** Full product terms, opened from the pitch card. */
function TermsDetails({ info }: { info: ProductInfo }) {
  const { t } = useTranslation('products');
  const join = (terms: number[]) => terms.join(', ');
  const ways = (
    [
      { key: 'card', terms: info.posTerms },
      { key: 'qr', terms: info.qrTerms },
    ] as const
  ).filter((w) => info.code === 'bnpl' && w.terms.length);

  return (
    <Flex vertical gap={16}>
      <Descriptions
        column={1}
        size="small"
        bordered
        items={[
          {
            key: 'rate',
            label: t('terms.rate'),
            children:
              info.ratePercent === null
                ? t('terms.rateNone')
                : t('terms.rateValue', { rate: info.ratePercent }),
          },
          { key: 'payout', label: t('terms.payout'), children: t('terms.payoutValue') },
          {
            key: 'buyer',
            label: t('terms.buyerTerms'),
            children: t('terms.buyerTermsValue', { terms: join(info.terms) }),
          },
          {
            key: 'default',
            label: t('terms.defaultTerm'),
            children: t('terms.buyerTermsValue', { terms: info.defaultTerm }),
          },
          ...(info.issuerLimits.length
            ? [
                {
                  key: 'issuers',
                  label: t('terms.issuers'),
                  children: info.issuerLimits
                    .map((l) => t('wizard.issuerLimit', { bank: l.bank, term: l.maxTerm }))
                    .join(' · '),
                },
              ]
            : []),
          {
            key: 'offer',
            label: t('terms.offer'),
            children: t('terms.offerValue', { version: info.offerVersion }),
          },
        ]}
      />
      {!!ways.length && (
        <Flex vertical gap={8}>
          <Typography.Text strong>{t('terms.howPays')}</Typography.Text>
          {ways.map((w) => (
            <div key={w.key}>
              <Typography.Text strong>{t(`terms.${w.key}`)}</Typography.Text>
              <div className="muted">{t(`terms.${w.key}Text`, { terms: join(w.terms) })}</div>
            </div>
          ))}
        </Flex>
      )}
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        {t('terms.sameForMerchant')} {t('terms.legal')}
      </Typography.Text>
    </Flex>
  );
}

/** Why the installment product is worth it: three key figures, details on demand. */
export function ProductPitch({ info }: { info: ProductInfo & { code: InstallmentProduct } }) {
  const { t } = useTranslation(['products', 'common']);
  const [open, setOpen] = useState(false);
  const highlights = [
    {
      key: 'rate',
      value: `${info.ratePercent ?? 0}%`,
      label: info.ratePercent === null ? t('pitch.noRate') : t('pitch.rate'),
    },
    { key: 'payout', value: t('pitch.payoutValue'), label: t('pitch.payout') },
    { key: 'term', value: t('pitch.termValue', { term: Math.max(...info.terms) }), label: t('pitch.term') },
  ];

  return (
    <Card className={styles.pitch} styles={{ body: { padding: 20 } }}>
      <Flex vertical gap={16}>
        <Flex vertical gap={4}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {t(`pitch.title.${info.code}`)}
          </Typography.Title>
          <Typography.Text type="secondary">
            {t(`pitch.lead.${info.code}`, { rate: info.ratePercent })}
          </Typography.Text>
        </Flex>
        <div className={styles.highlights}>
          {highlights.map((h) => (
            <div key={h.key} className={styles.highlight}>
              <span className={styles.highlightValue}>{h.value}</span>
              <span className={styles.highlightLabel}>{h.label}</span>
            </div>
          ))}
        </div>
        <Flex gap={12} align="center" wrap>
          <Typography.Text type="secondary" style={{ flex: 1, minWidth: 220, fontSize: 13 }}>
            {t('pitch.footnote')}
          </Typography.Text>
          <Button type="link" onClick={() => setOpen(true)}>
            {t('pitch.more')} <RightOutlined />
          </Button>
        </Flex>
      </Flex>
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={640}
        title={t('terms.detailsTitle', { product: t(`common:product.${info.code}`) })}
        destroyOnHidden
      >
        <TermsDetails info={info} />
      </Modal>
    </Card>
  );
}
