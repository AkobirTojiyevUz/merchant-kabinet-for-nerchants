import { PhoneOutlined } from '@ant-design/icons';
import { Button, Grid } from 'antd';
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
  // phones get an icon and a one-word link so the header stays on one line
  const wide = Grid.useBreakpoint().sm;

  return (
    <>
      {callback && (
        <Button icon={<PhoneOutlined />} aria-label={t('header.callMe')} onClick={openCallback}>
          {wide && t('header.callMe')}
        </Button>
      )}
      {login && (
        <Button
          type="link"
          onClick={() => void navigate('/login')}
          style={{ paddingInline: wide ? undefined : 10 }}
        >
          {wide ? t('header.haveCabinet') : t('header.signIn')}
        </Button>
      )}
      {callbackModal}
    </>
  );
}
