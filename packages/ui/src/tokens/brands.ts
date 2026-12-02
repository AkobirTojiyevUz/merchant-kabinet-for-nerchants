import { palette } from './palette';
import { baseTones, type Tone, type ToneColors } from './semantic';

export interface Brand {
  name: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  link: string;
  linkHover: string;
  /** Sidebar / dark chrome */
  chrome: string;
  chromeText: string;
  chromeMuted: string;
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
    link: palette.blue[700],
    linkHover: palette.blue[800],
    chrome: palette.navy[800],
    chromeText: palette.navy.text,
    chromeMuted: palette.navy.muted,
    inverse: palette.navy[800],
    info: { bg: palette.blue[100], fg: palette.blue[700] },
  },
  admin: {
    name: 'admin',
    primary: palette.violet[500],
    primaryHover: palette.violet[600],
    primarySoft: palette.violet[50],
    link: palette.violet[600],
    linkHover: palette.violet[700],
    chrome: palette.plum[900],
    chromeText: palette.plum.text,
    chromeMuted: palette.plum.muted,
    inverse: palette.plum[800],
    info: { bg: palette.violet[100], fg: palette.violet[600] },
  },
} as const satisfies Record<string, Brand>;

export type BrandName = keyof typeof brands;

export const tonesFor = (brand: Brand): Record<Tone, ToneColors> => ({ ...baseTones, info: brand.info });
