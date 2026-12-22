import { ArrowLeftOutlined } from '@ant-design/icons';
import { AuthPanel } from '@uzcard/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Showcase } from '@/features/registration/components/Showcase';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shows «Назад ко входу» above the title. */
  backToLogin?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}

/** Sign-in screens of the cabinet: the shared auth panel plus the way back to login. */
export function AuthCard({ backToLogin, ...panel }: Props) {
  const { t } = useTranslation('auth');
  return (
    <AuthPanel
      {...panel}
      aside={<Showcase />}
      back={
        backToLogin && (
          <Link to="/login">
            <ArrowLeftOutlined /> {t('backToLogin')}
          </Link>
        )
      }
    />
  );
}
