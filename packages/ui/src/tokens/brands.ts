import { palette } from './palette';
import { baseTones, type Tone, type ToneColors } from './semantic';

export interface Brand {
  name: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  /** Brand-tinted surfaces: selected nav item, active tab, selected row; `ink` is text on them. */
  tint: string;
  tintStrong: string;
  ink: string;
  /** Focus ring around an active input. */
  ring: string;
  link: string;
  linkHover: string;
  /** Toasts, selected chips, dark segmented */
  inverse: string;
  info: ToneColors;
}

/**
 * Each app picks one brand. Re-skinning an app = editing its brand here;
 * no component hard-codes a colour.
 */
export const brands = {
  merchant: {
    name: 'merchant',
    primary: palette.blue[500],
    primaryHover: palette.blue[600],
    primarySoft: palette.blue[50],
    tint: palette.blue[175],
    tintStrong: palette.blue[150],
    ink: palette.blue[700],
    ring: palette.blue.ring,
    link: palette.blue[700],
    linkHover: palette.blue[800],
    inverse: palette.ink[900],
    info: { bg: palette.blue[150], fg: palette.blue[700] },
  },
} as const satisfies Record<string, Brand>;

export type BrandName = keyof typeof brands;

export const tonesFor = (brand: Brand): Record<Tone, ToneColors> => ({ ...baseTones, info: brand.info });
