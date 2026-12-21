import { Button, Flex, InputNumber, Skeleton, Typography } from 'antd';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Caption } from '@uzcard/ui';
import { loadYandexMaps, type Coords, type YMap, type YPlacemark } from '@/shared/maps/yandex';
import { branchesApi } from '../api';
import styles from './LocationField.module.css';

type Point = { lat: number; lng: number };

/** Tashkent: where a new branch's map opens. */
const CITY_CENTER: Coords = [41.311, 69.279];
const CITY_ZOOM = 11;
const PIN_ZOOM = 16;

const round = (value: number) => Math.round(value * 1e5) / 1e5;
const toPoint = ([lat, lng]: Coords): Point => ({ lat: round(lat), lng: round(lng) });
const toCoords = ({ lat, lng }: Point): Coords => [lat, lng];

interface Props {
  value?: Point | null;
  onChange?: (value: Point | null) => void;
  /** Address currently typed in the form: an empty one is filled from the pin, a typed one is only suggested. */
  address: string;
  onAddress: (address: string) => void;
  /** The address the pin resolved to: `picked` when the merchant just put the pin, false for a saved one. */
  onPlace?: (address: string, picked: boolean) => void;
  invalid?: boolean;
  disabled?: boolean;
}

/** Map first: the pin is the source of the address, the merchant then adds the house or a landmark. */
export function LocationField({ value, onChange, address, onAddress, onPlace, invalid, disabled }: Props) {
  const { t, i18n } = useTranslation('branches');
  const [nearby, setNearby] = useState<string | null>(null);
  const [map, setMap] = useState<'loading' | 'ready' | 'failed'>('loading');
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<YMap | null>(null);
  const pinRef = useRef<YPlacemark | null>(null);

  const place = async (point: Point) => {
    onChange?.(point);
    setNearby(null);
    try {
      const found = await branchesApi.reverseGeocode(point);
      if (!found.address) return;
      onPlace?.(found.address, true);
      const typed = address.trim();
      if (!typed) onAddress(found.address);
      else if (found.address !== typed) setNearby(found.address);
    } catch {
      // the address can always be typed by hand
    }
  };

  // The map is created once; its handlers read the current props through effect events.
  const pick = useEffectEvent((coords: Coords) => {
    if (!disabled) void place(toPoint(coords));
  });
  const mapSetup = useEffectEvent(() => ({ start: value, language: i18n.language, locked: !!disabled }));

  useEffect(() => {
    let cancelled = false;
    const { start, language, locked } = mapSetup();
    loadYandexMaps(language)
      .then((ymaps) => {
        if (cancelled || !container.current) return;
        const instance = new ymaps.Map(
          container.current,
          {
            center: start ? toCoords(start) : CITY_CENTER,
            zoom: start ? PIN_ZOOM : CITY_ZOOM,
            controls: ['zoomControl', 'geolocationControl', 'typeSelector'],
          },
          { suppressMapOpenBlock: true },
        );
        instance.events.add('click', (event) => pick(event.get('coords')));
        const pin = new ymaps.Placemark(
          start ? toCoords(start) : CITY_CENTER,
          {},
          {
            preset: 'islands#dotIcon',
            iconColor: getComputedStyle(container.current).getPropertyValue('--brand-primary').trim(),
            draggable: !locked,
          },
        );
        pin.events.add('dragend', () => pick(pin.geometry.getCoordinates()));
        if (start) instance.geoObjects.add(pin);
        mapRef.current = instance;
        pinRef.current = pin;
        setMap('ready');
      })
      .catch(() => !cancelled && setMap('failed'));
    return () => {
      cancelled = true;
      mapRef.current?.destroy();
      mapRef.current = null;
      pinRef.current = null;
    };
  }, []);

  // a saved pin: resolve it once so the form can compare it with the chosen district
  const placeSaved = useEffectEvent((address: string) => onPlace?.(address, false));
  useEffect(() => {
    const { start } = mapSetup();
    if (!start) return;
    let cancelled = false;
    branchesApi
      .reverseGeocode(start)
      .then((found) => !cancelled && found.address && placeSaved(found.address))
      .catch(() => {
        // no comparison then; the form still saves
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // keep the pin where the form says: map clicks, drags, typed coordinates, «Убрать точку»
  const shown = useRef(!!value);
  useEffect(() => {
    const instance = mapRef.current;
    const pin = pinRef.current;
    if (map !== 'ready' || !instance || !pin) return;
    if (!value) {
      if (shown.current) instance.geoObjects.remove(pin);
      shown.current = false;
      return;
    }
    pin.geometry.setCoordinates(toCoords(value));
    if (!shown.current) {
      instance.geoObjects.add(pin);
      shown.current = true;
      instance.setCenter(toCoords(value), Math.max(instance.getZoom(), PIN_ZOOM), { duration: 300 });
    }
  }, [map, value]);

  useEffect(() => {
    pinRef.current?.options.set('draggable', !disabled);
  }, [map, disabled]);

  return (
    <Flex vertical gap={10}>
      <div className={`${styles.map} ${invalid ? styles.invalid : ''}`} aria-label={t('form.mapHint')}>
        <div ref={container} className={styles.canvas} />
        {map === 'loading' && <Skeleton.Node active className={styles.overlay} />}
        {map === 'failed' && <span className={styles.overlay}>{t('form.mapFailed')}</span>}
      </div>

      <Caption>
        {map === 'failed' ? '' : value ? t('form.mapPinned') : t('form.mapEmpty')} {t('form.mapPurpose')}
      </Caption>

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

      {(value || map === 'failed') && (
        <Flex gap={12} wrap align="end">
          {(['lat', 'lng'] as const).map((axis) => (
            <Flex key={axis} vertical gap={4}>
              <Typography.Text style={{ fontSize: 13 }}>{t(`form.${axis}`)}</Typography.Text>
              <InputNumber
                value={value?.[axis]}
                step={0.0001}
                decimalSeparator=","
                disabled={disabled}
                style={{ width: 160 }}
                onChange={(next) => {
                  if (typeof next !== 'number') return;
                  const base = value ?? toPoint(CITY_CENTER);
                  onChange?.({ ...base, [axis]: round(next) });
                }}
              />
            </Flex>
          ))}
          {value && (
            <Button
              onClick={() => {
                onChange?.(null);
                setNearby(null);
              }}
              disabled={disabled}
            >
              {t('form.removePin')}
            </Button>
          )}
        </Flex>
      )}
    </Flex>
  );
}
