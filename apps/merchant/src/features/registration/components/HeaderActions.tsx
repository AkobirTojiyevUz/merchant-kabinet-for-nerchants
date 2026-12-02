import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCallbackModal } from './CallbackModal';

interface Props {
  callback?: boolean;
  login?: boolean;
}

/** Header buttons of public registration screens (spec: callback everywhere but landing, login link on landing and key step). */
export function HeaderActions({ callback, login }: Props) {
  const { t } = useTranslation('registration');
  const navigate = useNavigate();
  const [openCallback, callbackModal] = useCallbackModal();

  return (
    <>
      {callback && <Button onClick={openCallback}>{t('header.callMe')}</Button>}
      {login && (
        <Button type="link" onClick={() => void navigate('/login')}>
          {t('header.haveCabinet')}
        </Button>
      )}
      {callbackModal}
    </>
  );
}
