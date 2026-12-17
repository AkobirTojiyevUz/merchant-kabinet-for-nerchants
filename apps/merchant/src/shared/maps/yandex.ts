import { env } from '@/config/env';

/** The part of Yandex Maps JS API 2.1 the cabinet uses. Docs: yandex.ru/dev/jsapi-v2-1 */
export type Coords = [lat: number, lng: number];

interface EventManager<T> {
  add(type: string, handler: (event: T) => void): void;
}

interface MapEvent {
  get(name: 'coords'): Coords;
}

export interface YPlacemark {
  geometry: { getCoordinates(): Coords; setCoordinates(coords: Coords): void };
  events: EventManager<unknown>;
  options: { set(name: 'draggable', value: boolean): void };
}

export interface YMap {
  events: EventManager<MapEvent>;
  geoObjects: { add(object: YPlacemark): void; remove(object: YPlacemark): void };
  setCenter(center: Coords, zoom?: number, options?: { duration?: number }): void;
  getZoom(): number;
  destroy(): void;
}

export interface YMaps {
  ready(onReady: () => void, onError: (error: unknown) => void): void;
  Map: new (
    element: HTMLElement,
    state: { center: Coords; zoom: number; controls: string[] },
    options?: { suppressMapOpenBlock?: boolean },
  ) => YMap;
  Placemark: new (
    coords: Coords,
    properties: object,
    options: { preset?: string; iconColor?: string; draggable?: boolean },
  ) => YPlacemark;
}

declare global {
  interface Window {
    ymaps?: YMaps;
  }
}

const LOCALES: Record<string, string> = { ru: 'ru_RU', uz: 'uz_UZ' };

let loading: Promise<YMaps> | null = null;

/**
 * Loads the API once per page. The key (`VITE_YANDEX_MAPS_API_KEY`) is bound to the
 * site's domains in the Yandex developer cabinet; without it the API still works for development.
 */
export function loadYandexMaps(language: string): Promise<YMaps> {
  loading ??= new Promise<YMaps>((resolve, reject) => {
    const params = new URLSearchParams({ lang: LOCALES[language] ?? LOCALES.ru });
    if (env.yandexMapsApiKey) params.set('apikey', env.yandexMapsApiKey);
    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?${params}`;
    script.async = true;
    script.onload = () => {
      const { ymaps } = window;
      if (!ymaps) return reject(new Error('Yandex Maps did not initialise'));
      ymaps.ready(() => resolve(ymaps), reject);
    };
    script.onerror = () => reject(new Error('Yandex Maps did not load'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // let the next form try again (a blocked network may come back)
    loading = null;
    throw error;
  });
  return loading;
}
