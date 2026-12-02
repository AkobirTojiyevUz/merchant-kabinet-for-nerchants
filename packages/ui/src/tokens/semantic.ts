import { palette } from './palette';

/** Brand-independent roles: text, surfaces, borders, feedback colours. */
export const neutral = {
  text: palette.ink[900],
  textStrong: palette.ink[700],
  textMuted: palette.ink[500],
  textSubtle: palette.ink[400],
  surface: palette.white,
  surfaceAlt: palette.slate[50],
  canvas: palette.slate[100],
  border: palette.slate[200],
  borderStrong: palette.slate[300],
  danger: palette.red[600],
  dangerText: palette.red[700],
  success: palette.green[700],
  warning: palette.amber[600],
  counter: palette.red[500],
} as const;

export type Tone = 'success' | 'warning' | 'danger' | 'error' | 'neutral' | 'info' | 'suspended';

export interface ToneColors {
  bg: string;
  fg: string;
}

/** Status pill colours. `info` follows the brand, so it is filled in per brand. */
export const baseTones: Record<Exclude<Tone, 'info'>, ToneColors> = {
  success: { bg: palette.green[50], fg: palette.green[700] },
  warning: { bg: palette.amber[50], fg: palette.amber[800] },
  danger: { bg: palette.red[50], fg: palette.red[700] },
  error: { bg: palette.orange[50], fg: palette.orange[700] },
  neutral: { bg: palette.slate[150], fg: palette.slate[600] },
  suspended: { bg: palette.indigo[50], fg: palette.indigo[700] },
};

/** Callout boxes (banners) — background + border. */
export const callouts = {
  warning: { bg: palette.amber[100], border: palette.amber[200] },
  danger: { bg: palette.red[100], border: palette.red[200] },
} as const;

export const radii = { sm: 8, md: 10, lg: 12, xl: 16, pill: 999 } as const;

export const typography = {
  fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  fontSize: 14,
} as const;
