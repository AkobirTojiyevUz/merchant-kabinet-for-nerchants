import { PHONE_QUERY, useMediaQuery } from '@uzcard/ui';
import { Steps } from 'antd';
import { useTranslation } from 'react-i18next';
import styles from '../registration.module.css';

const STEPS = ['sign', 'data', 'done'] as const;

/** «1 Подпись ЭЦП · 2 Данные · 3 Готово» */
export function RegistrationSteps({ current }: { current: 0 | 1 | 2 }) {
  const { t } = useTranslation('registration');
  // side by side a phone breaks the words: there the names go under the numbers
  const phone = useMediaQuery(PHONE_QUERY);
  return (
    <Steps
      titlePlacement={phone ? 'vertical' : 'horizontal'}
      size="small"
      current={current}
      responsive={false}
      className={styles.steps}
      items={STEPS.map((key) => ({ title: t(`steps.${key}`) }))}
    />
  );
}
