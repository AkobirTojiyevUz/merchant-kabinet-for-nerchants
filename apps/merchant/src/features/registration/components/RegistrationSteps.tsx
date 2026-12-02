import { Steps } from 'antd';
import { useTranslation } from 'react-i18next';

const STEPS = ['sign', 'data', 'done'] as const;

/** «1 Подпись ЭЦП · 2 Данные · 3 Готово» */
export function RegistrationSteps({ current }: { current: 0 | 1 | 2 }) {
  const { t } = useTranslation('registration');
  return (
    <Steps
      size="small"
      current={current}
      responsive={false}
      style={{ maxWidth: 520 }}
      items={STEPS.map((key) => ({ title: t(`steps.${key}`) }))}
    />
  );
}
