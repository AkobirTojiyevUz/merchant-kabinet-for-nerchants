import { AimOutlined, EnvironmentFilled } from '@ant-design/icons';
import { describeError, feedback } from '@uzcard/ui';
import { Button, Flex, InputNumber, Typography } from 'antd';
import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { branchesApi } from '../api';
import styles from './LocationField.module.css';

type Point = { lat: number; lng: number };

/** Visible area of the picker — the city of Tashkent. A map SDK replaces this panel in production. */
const BOUNDS = { north: 41.4, south: 41.2, west: 69.13, east: 69.38 };

const toPercent = ({ lat, lng }: Point) => ({
  left: `${((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100}%`,
  top: `${((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * 100}%`,
});

const round = (value: number) => Math.round(value * 1e5) / 1e5;

interface Props {
  value?: Point | null;
  onChange?: (value: Point | null) => void;
  /** Text used for «Найти по адресу». */
  address: string;
  invalid?: boolean;
  disabled?: boolean;
}

export function LocationField({ value, onChange, address, invalid, disabled }: Props) {
  const { t } = useTranslation('branches');
  const [searching, setSearching] = useState(false);

  const pick = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onChange?.({
      lat: round(BOUNDS.north - y * (BOUNDS.north - BOUNDS.south)),
      lng: round(BOUNDS.west + x * (BOUNDS.east - BOUNDS.west)),
    });
  };

  const geocode = async () => {
    if (!address.trim()) return feedback.info(t('form.addressFirst'));
    setSearching(true);
    try {
      const found = await branchesApi.geocode(address);
      onChange?.({ lat: found.lat, lng: found.lng });
      feedback.success(t('form.geocoded'));
    } catch (error) {
      feedback.error(describeError(error));
    } finally {
      setSearching(false);
    }
  };

  return (
    <Flex vertical gap={10}>
      <Flex gap={8} wrap>
        <Button icon={<AimOutlined />} onClick={() => void geocode()} loading={searching} disabled={disabled}>
          {t('form.findByAddress')}
        </Button>
        {value && (
          <Button onClick={() => onChange?.(null)} disabled={disabled}>
            {t('form.removePin')}
          </Button>
        )}
      </Flex>

      <div
        className={`${styles.map} ${invalid ? styles.invalid : ''}`}
        onClick={pick}
        role="button"
        tabIndex={0}
        aria-label={t('form.mapHint')}
      >
        {value ? (
          <EnvironmentFilled className={styles.pin} style={toPercent(value)} />
        ) : (
          <span className={styles.hint}>{t('form.mapHint')}</span>
        )}
      </div>

      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {value ? t('form.mapPinned') : t('form.mapEmpty')} {t('form.mapPurpose')}
      </Typography.Text>

      {value && (
        <Flex gap={12} wrap>
          {(['lat', 'lng'] as const).map((axis) => (
            <Flex key={axis} vertical gap={4}>
              <Typography.Text style={{ fontSize: 13 }}>{t(`form.${axis}`)}</Typography.Text>
              <InputNumber
                value={value[axis]}
                step={0.0001}
                decimalSeparator=","
                disabled={disabled}
                style={{ width: 160 }}
                onChange={(next) => typeof next === 'number' && onChange?.({ ...value, [axis]: round(next) })}
              />
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  );
}
