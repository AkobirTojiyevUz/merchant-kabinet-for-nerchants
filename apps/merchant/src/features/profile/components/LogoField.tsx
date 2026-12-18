import { UploadOutlined } from '@ant-design/icons';
import { feedback, initials, useAction } from '@uzcard/ui';
import { Avatar, Button, Flex, Typography, Upload } from 'antd';
import { useTranslation } from 'react-i18next';
import { useMerchantId, useSession } from '@/shared/session/useSession';
import { profileApi, profileKeys, type MerchantProfile } from '../api';

/** What the server accepts: it checks the file content, not the name. */
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_MB = 2;

export function LogoField({ profile }: { profile: MerchantProfile }) {
  const { t } = useTranslation('profile');
  const merchantId = useMerchantId();
  const { access } = useSession();

  const upload = useAction((file: File) => profileApi.uploadLogo(merchantId, file), {
    invalidate: [profileKeys.profile(merchantId)],
    success: t('logo.sent'),
  });

  const check = (file: File) => {
    if (!TYPES.includes(file.type)) feedback.error(t('logo.wrongType'));
    else if (file.size > MAX_SIZE_MB * 1024 * 1024) feedback.error(t('logo.tooLarge'));
    else upload.mutate(file);
    return false;
  };

  return (
    <Flex gap={16} align="center" wrap>
      <Avatar
        shape="square"
        size={56}
        src={profile.logo.url ?? undefined}
        style={{ background: 'var(--brand-chrome)', fontWeight: 700 }}
      >
        {initials(profile.tradeName)}
      </Avatar>
      <Flex vertical gap={6} style={{ flex: 1, minWidth: 220 }}>
        {access.has('profile') && (
          <Upload accept={TYPES.join(',')} showUploadList={false} beforeUpload={check}>
            <Button icon={<UploadOutlined />} loading={upload.isPending}>
              {profile.logo.status === 'none' ? t('logo.upload') : t('logo.replace')}
            </Button>
          </Upload>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('logo.formats')}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('logo.moderation')}
        </Typography.Text>
      </Flex>
    </Flex>
  );
}
