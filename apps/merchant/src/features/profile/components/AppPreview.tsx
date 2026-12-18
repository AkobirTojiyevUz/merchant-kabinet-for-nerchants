import { initials } from '@uzcard/ui';
import { Avatar, Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { Pill } from '@/shared/ui/StatusBadge';
import type { MerchantProfile } from '../api';
import { useProductInfo } from '@/features/products/api';
import { useSubcategory } from '@/shared/categories/api';
import styles from './AppPreview.module.css';

/** How the merchant card looks to buyers in the UZCARD app. */
export function AppPreview({ profile }: { profile: MerchantProfile }) {
  const { t } = useTranslation('profile');
  const subcategory = useSubcategory();
  const logo = profile.logo.status === 'ok' ? profile.logo.url : null;
  const bnpl = useProductInfo('bnpl');

  return (
    <Card title={t('preview.title')}>
      <div className={styles.phone}>
        <Flex gap={12} align="center">
          <Avatar shape="square" size={48} src={logo ?? undefined} className={styles.logo}>
            {initials(profile.tradeName)}
          </Avatar>
          <Flex vertical>
            <Typography.Text strong>{profile.tradeName}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {subcategory(profile.category)?.name}
            </Typography.Text>
          </Flex>
        </Flex>
        <Flex vertical gap={6} style={{ marginTop: 12 }}>
          <Pill tone="info" plain>
            {t('preview.badge')}
          </Pill>
          {bnpl && (
            <Typography.Text style={{ fontSize: 13 }}>
              {t('preview.terms', { pos: bnpl.posTerms.join(', '), qr: bnpl.qrTerms.join(', ') })}
            </Typography.Text>
          )}
        </Flex>
        <div className={styles.branches}>
          {profile.visibleBranches.length ? (
            profile.visibleBranches.map((b) => (
              <Typography.Text key={b.shortName} style={{ fontSize: 13 }}>
                {b.shortName} · {b.weekdays}
              </Typography.Text>
            ))
          ) : (
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {t('preview.noBranches')}
            </Typography.Text>
          )}
        </div>
      </div>
    </Card>
  );
}
