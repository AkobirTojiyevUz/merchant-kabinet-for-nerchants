import { Checkbox, Flex, Input, Typography } from 'antd';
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
            <Checkbox
              checked={off}
              disabled={disabled}
              onChange={(e) => set(day, e.target.checked ? DAY_OFF : '')}
            >
              {t('form.dayOff')}
            </Checkbox>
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
