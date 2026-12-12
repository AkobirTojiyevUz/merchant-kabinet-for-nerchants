import { SafetyCertificateOutlined } from '@ant-design/icons';
import { ApiError, describeError } from '@uzcard/ui';
import { Button } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EdsError } from '@/shared/eds/client';
import { edsErrorKey, isSignCancelled, useSignature } from '@/shared/eds/useSignature';
import { authApi, type LoginResult } from '../api';

/**
 * Sign-in with an E-IMZO key: the key signs a one-time challenge of E-IMZO-SERVER,
 * the backend checks it with `/backend/auth` and finds the user by the certificate.
 */
export function EdsLoginButton({
  onResult,
  onError,
}: {
  onResult: (result: LoginResult) => void;
  onError: (message: string) => void;
}) {
  const { t } = useTranslation(['auth', 'common']);
  const { sign } = useSignature();
  const [busy, setBusy] = useState(false);

  const describe = (error: unknown) => {
    if (error instanceof EdsError) return t(`common:${edsErrorKey(error)}`);
    if (error instanceof ApiError && error.status === 404) return t('eds.notLinked');
    if (error instanceof ApiError && error.status === 401) return t('eds.rejected');
    return describeError(error);
  };

  const signIn = async () => {
    setBusy(true);
    try {
      const { signature } = await sign({ purpose: 'auth', items: [t('eds.signItem')] });
      onResult(await authApi.loginWithEds(signature));
    } catch (error) {
      if (!isSignCancelled(error)) onError(describe(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button block icon={<SafetyCertificateOutlined />} loading={busy} onClick={() => void signIn()}>
      {t('eds.submit')}
    </Button>
  );
}
