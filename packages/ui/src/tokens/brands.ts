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
  /** The current item of the side menu: deeper than `tint`, so it is seen at a glance. */
  nav: string;
  ink: string;
  /** Large brand surfaces under white text. */
  hero: string;
  /** Focus ring around an active input. */
  ring: string;
  link: string;
  linkHover: string;
  /** Toasts, selected chips, dark segmented */
  inverse: string;
  /** Seed of informational notices. */
  infoBase: string;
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
      primary: palette.violet[500],
      primaryHover: palette.violet[600],
      primarySoft: palette.violet[50],
      accent: palette.violet[500],
      tint: palette.violet[175],
      tintStrong: palette.violet[150],
      nav: palette.violet[200],
      ink: palette.violet[700],
      hero: palette.violet.hero,
      ring: palette.violet.ring,
      link: palette.violet[600],
      linkHover: palette.violet[800],
      inverse: palette.ink[900],
      infoBase: palette.blue[500],
      info: { bg: palette.blue[150], fg: palette.blue[700] },
    },
    dark: {
      primary: palette.violet.night[500],
      primaryHover: palette.violet.night[400],
      primarySoft: palette.violet.night.soft,
      accent: palette.violet.night.link,
      tint: palette.violet.night.tint,
      tintStrong: palette.violet.night.tintStrong,
      nav: palette.violet.night.nav,
      ink: palette.violet.night.ink,
      hero: palette.violet.night.hero,
      ring: palette.violet.night.ring,
      link: palette.violet.night.link,
      linkHover: palette.violet.night.linkHover,
      inverse: palette.night[800],
      infoBase: palette.blue.night[500],
      info: { bg: palette.blue.night.tintStrong, fg: palette.blue.night.ink },
    },
  },
} as const satisfies Record<string, BrandTheme>;

export type BrandName = keyof typeof brands;

export const tonesFor = (brand: Brand, mode: ThemeMode): Record<Tone, ToneColors> => ({
  ...baseTonesFor(mode),
  info: brand.info,
});
