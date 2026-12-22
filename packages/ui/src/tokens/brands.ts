import { palette } from './palette';
import { baseTonesFor, type ThemeMode, type Tone, type ToneColors } from './semantic';

/** One brand in one mode. */
export interface Brand {
  /** Solid fills under white text: primary buttons, the current nav item, counters. */
  primary: string;
  primaryHover: string;
  primarySoft: string;
  /** Brand colour as a line or text on a card: link buttons, hovered outlines, focus ring. */
  accent: string;
  /** Brand-tinted surfaces: selected nav item, active tab, selected row; `ink` is text on them. */
  tint: string;
  tintStrong: string;
  ink: string;
  /** Primary buttons and the current nav item. */
  gradient: string;
  /** Large brand surfaces under white text. */
  hero: string;
  /** Focus ring around an active input. */
  ring: string;
  link: string;
  linkHover: string;
  /** Toasts, selected chips, dark segmented */
  inverse: string;
  info: ToneColors;
}

export interface BrandTheme {
  name: string;
  light: Brand;
  dark: Brand;
}

/**
 * Each app picks one brand. Re-skinning an app = editing its brand here;
 * no component hard-codes a colour.
 */
export const brands = {
  merchant: {
    name: 'merchant',
    light: {
      primary: palette.blue[500],
      primaryHover: palette.blue[600],
      primarySoft: palette.blue[50],
      accent: palette.blue[500],
      tint: palette.blue[175],
      tintStrong: palette.blue[150],
      ink: palette.blue[700],
      gradient: palette.blue.gradient,
      hero: palette.blue.hero,
      ring: palette.blue.ring,
      link: palette.blue[700],
      linkHover: palette.blue[800],
      inverse: palette.ink[900],
      info: { bg: palette.blue[150], fg: palette.blue[700] },
    },
    dark: {
      primary: palette.blue.night[500],
      primaryHover: palette.blue.night[400],
      primarySoft: palette.blue.night.soft,
      accent: palette.blue.night.link,
      tint: palette.blue.night.tint,
      tintStrong: palette.blue.night.tintStrong,
      ink: palette.blue.night.ink,
      gradient: palette.blue.night.gradient,
      hero: palette.blue.night.hero,
      ring: palette.blue.night.ring,
      link: palette.blue.night.link,
      linkHover: palette.blue.night.linkHover,
      inverse: palette.night[800],
      info: { bg: palette.blue.night.tintStrong, fg: palette.blue.night.ink },
    },
  },
} as const satisfies Record<string, BrandTheme>;

export type BrandName = keyof typeof brands;

export const tonesFor = (brand: Brand, mode: ThemeMode): Record<Tone, ToneColors> => ({
  ...baseTonesFor(mode),
  info: brand.info,
});
