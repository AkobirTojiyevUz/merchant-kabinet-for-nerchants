import { EnvironmentFilled } from '@ant-design/icons';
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
  /** Address currently typed in the form: an empty one is filled from the pin, a typed one is only suggested. */
  address: string;
  onAddress: (address: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}

/** Map first: the pin is the source of the address, the merchant then adds the house or a landmark. */
export function LocationField({ value, onChange, address, onAddress, invalid, disabled }: Props) {
  const { t } = useTranslation('branches');
  const [nearby, setNearby] = useState<string | null>(null);

  const place = async (point: Point) => {
    onChange?.(point);
    setNearby(null);
    try {
      const found = await branchesApi.reverseGeocode(point);
      if (!found.address) return;
      if (!address.trim()) onAddress(found.address);
      else if (found.address !== address.trim()) setNearby(found.address);
    } catch {
      // the address can always be typed by hand
    }
  };

  const pick = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    void place({
      lat: round(BOUNDS.north - y * (BOUNDS.north - BOUNDS.south)),
      lng: round(BOUNDS.west + x * (BOUNDS.east - BOUNDS.west)),
    });
  };

  return (
    <Flex vertical gap={10}>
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

      {nearby && (
        <Flex gap={8} align="center" wrap>
          <Typography.Text style={{ fontSize: 13 }}>{t('form.nearby', { address: nearby })}</Typography.Text>
          <Button
            size="small"
            type="link"
            onClick={() => {
              onAddress(nearby);
              setNearby(null);
            }}
          >
            {t('form.useNearby')}
          </Button>
        </Flex>
      )}

      {value && (
        <Flex gap={12} wrap align="end">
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
          <Button
            onClick={() => {
              onChange?.(null);
              setNearby(null);
            }}
            disabled={disabled}
          >
            {t('form.removePin')}
          </Button>
        </Flex>
      )}
    </Flex>
  );
}
