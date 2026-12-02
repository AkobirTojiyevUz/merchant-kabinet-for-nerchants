import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate, useRouteError } from 'react-router';

interface Props {
  kind?: 'notFound' | 'forbidden';
}

export function ErrorScreen({ kind }: Props) {
  const { t } = useTranslation('ui');
  const navigate = useNavigate();
  const routeError = useRouteError();

  const status = kind === 'forbidden' ? '403' : kind === 'notFound' ? '404' : '500';
  const title = kind ? t(`errorPage.${kind}`) : t('state.unexpected');

  return (
    <Result
      status={status}
      title={title}
      subTitle={!kind && routeError instanceof Error ? routeError.message : undefined}
      extra={
        <Button type="primary" onClick={() => navigate('/')}>
          {t('errorPage.home')}
        </Button>
      }
    />
  );
}
