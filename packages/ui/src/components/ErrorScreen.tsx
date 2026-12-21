import { Button, Result } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useRouteError } from 'react-router';
import { isStaleBuildError, reloadForNewBuild } from '../lib/staleBuild';

interface Props {
  kind?: 'notFound' | 'forbidden';
}

export function ErrorScreen({ kind }: Props) {
  const { t } = useTranslation('ui');
  const navigate = useNavigate();
  const routeError = useRouteError();
  // a tab from before the last deploy asked for a page file that is gone: load the new build
  const staleBuild = !kind && isStaleBuildError(routeError);

  useEffect(() => {
    if (staleBuild) reloadForNewBuild();
  }, [staleBuild]);

  if (staleBuild)
    return (
      <Result
        status="info"
        title={t('errorPage.updated')}
        subTitle={t('errorPage.updatedHint')}
        extra={
          <Button type="primary" onClick={() => window.location.reload()}>
            {t('errorPage.reload')}
          </Button>
        }
      />
    );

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
