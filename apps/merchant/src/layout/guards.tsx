import { LockOutlined } from '@ant-design/icons';
import { Button, Flex, Result, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { cabinetPath, SECTIONS, type Section } from '@/app/sections';
import { useSession } from '@/shared/session/useSession';

export function FullScreenSpinner() {
  return (
    <Flex align="center" justify="center" style={{ minHeight: '100vh' }}>
      <Spin size="large" />
    </Flex>
  );
}

export function RequireSession() {
  const { status, membership } = useSession();
  const location = useLocation();

  if (status === 'checking' || (status === 'authenticated' && !membership)) return <FullScreenSpinner />;
  if (status === 'anonymous')
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

function NoAccess() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { access, membership } = useSession();
  const role = membership?.systemRole ? t(`role.${membership.systemRole}`) : (membership?.roleName ?? '');

  return (
    <Result
      icon={<LockOutlined style={{ color: 'var(--color-text-muted)' }} />}
      title={t('noAccess.title')}
      subTitle={
        access.scoped
          ? t('noAccess.scoped', { role, branch: membership?.scopeLabel ?? '' })
          : t('noAccess.other')
      }
      extra={
        <Button
          type="primary"
          onClick={() => void navigate(access.scoped ? cabinetPath('operations') : cabinetPath('home'))}
        >
          {access.scoped ? t('noAccess.toOperations') : t('noAccess.toHome')}
        </Button>
      }
    />
  );
}

export function RequireSection({ section }: { section: Section }) {
  const { access } = useSession();
  return section.visible(access) ? <Outlet /> : <NoAccess />;
}

/** /cabinet → the first section this role can open (cashier lands on branch operations). */
export function CabinetHome() {
  const { access } = useSession();
  const first = SECTIONS.find((s) => s.visible(access));
  return <Navigate to={first ? `/cabinet/${first.path}` : '/login'} replace />;
}
