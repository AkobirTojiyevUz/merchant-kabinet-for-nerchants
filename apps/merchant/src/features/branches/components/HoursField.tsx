import { Flex, Input, Switch, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import type { Hours, Weekday } from '@/shared/types/entities';
import { DAY_OFF, isValidRange, normalizeRange, WEEKDAYS } from '../hours';

interface Props {
  value?: Hours;
  onChange?: (value: Hours) => void;
  disabled?: boolean;
}

/** One row per weekday group: "HH:MM–HH:MM" or a day off. */
export function HoursField({ value, onChange, disabled }: Props) {
  const { t } = useTranslation('branches');
  const hours = value ?? { weekdays: '', saturday: '', sunday: '' };
  const set = (day: Weekday, next: string) => onChange?.({ ...hours, [day]: next });

  return (
    <Flex vertical gap={8}>
      {WEEKDAYS.map((day) => {
        const off = hours[day] === DAY_OFF;
        const invalid = !isValidRange(hours[day]);
        return (
          <Flex key={day} align="center" gap={12} wrap>
            <Typography.Text style={{ width: 56 }}>{t(`days.${day}`)}</Typography.Text>
            <Input
              style={{ width: 180 }}
              placeholder="09:00–20:00"
              value={off ? '' : hours[day]}
              disabled={disabled || off}
              status={invalid ? 'error' : undefined}
              onChange={(e) => set(day, e.target.value)}
              onBlur={(e) => set(day, normalizeRange(e.target.value))}
              aria-label={t(`days.${day}`)}
            />
            {/* the words follow the state: a constant «day off» label was read as the day being off */}
            <Flex align="center" gap={8}>
              <Switch
                size="small"
                checked={!off}
                disabled={disabled}
                onChange={(open) => set(day, open ? '' : DAY_OFF)}
                aria-label={t('form.dayOpen', { day: t(`days.${day}`) })}
              />
              <Typography.Text type={off ? 'secondary' : undefined}>
                {off ? t('form.dayOff') : hours[day] ? t('form.dayWorking') : t('form.dayUnset')}
              </Typography.Text>
            </Flex>
            {invalid && (
              <Typography.Text type="danger" style={{ fontSize: 12 }}>
                {t('form.hoursFormat')}
              </Typography.Text>
            )}
          </Flex>
        );
      })}
    </Flex>
  );
}
