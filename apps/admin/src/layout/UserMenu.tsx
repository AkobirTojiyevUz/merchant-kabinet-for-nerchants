import { LogoutOutlined } from '@ant-design/icons';
import { UserMenu as AccountMenu } from '@uzcard/ui';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/shared/auth/useAuth';

export function UserMenu() {
  const { t } = useTranslation(['common', 'ui']);
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <AccountMenu
      name={user.name}
      caption={t(`role.${user.role}`)}
      menu={{
        items: [{ key: 'logout', icon: <LogoutOutlined />, label: t('ui:actions.logout'), danger: true }],
        onClick: () => void logout(),
      }}
    />
  );
}
