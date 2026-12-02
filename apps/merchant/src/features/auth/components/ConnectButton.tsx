import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

/** Header action on sign-in screens: start online registration. */
export function ConnectButton() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  return (
    <Button type="primary" onClick={() => void navigate('/register')}>
      {t('connect')}
    </Button>
  );
}
