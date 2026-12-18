import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';

/** integration-hub did not answer: product states are unknown, connect and retry are off until it does. */
export function StatesUnknown() {
  const { t } = useTranslation('terminals');
  return (
    <Alert type="warning" showIcon title={t('statesUnknown.title')} description={t('statesUnknown.text')} />
  );
}
