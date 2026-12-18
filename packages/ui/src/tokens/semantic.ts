import { palette } from './palette';

/** Brand-independent roles: text, surfaces, borders, feedback colours. */
export const neutral = {
  /** Body text and headings. */
  text: palette.ink[900],
  /** Form labels, table header text, nav items. */
  textStrong: palette.ink[700],
  /** Descriptions, secondary cell lines. */
  textMuted: palette.ink[600],
  /** Hints, placeholders, timestamps — still readable on the canvas. */
  textSubtle: palette.ink[500],
  surface: palette.white,
  /** Table header, read-only blocks inside a card. */
  surfaceAlt: palette.gray[75],
  /** Row hover. */
  surfaceHover: palette.gray[50],
  /** Pressed / selected neutral fill. */
  surfacePressed: palette.gray[150],
  /** Page background: a clear step darker than white, so cards and controls stand off it. */
  canvas: palette.gray[100],
  /** Dividers inside cards and between rows. */
  border: palette.gray[200],
  /** Line under the table header. */
  borderHeader: palette.gray[250],
  /** Card outline against the canvas. */
  borderCard: palette.gray[300],
  /** Outline of a secondary button. */
  borderButton: palette.gray[350],
  /** Input, select and checkbox outline: 3:1 against white, so a field is visible without focus. */
  borderStrong: palette.gray[400],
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

/**
 * Status pill colours: saturated enough to read as a colour on a white row (not a grey smudge),
 * text 5.8–8.6:1 on its pill. `info` follows the brand, so it is filled in per brand.
 */
export const baseTones: Record<Exclude<Tone, 'info'>, ToneColors> = {
  success: { bg: palette.green[100], fg: palette.green[800] },
  warning: { bg: palette.amber[150], fg: palette.amber[900] },
  danger: { bg: palette.red[150], fg: palette.red[800] },
  error: { bg: palette.orange[100], fg: palette.orange[800] },
  neutral: { bg: palette.slate[200], fg: palette.slate[800] },
  suspended: { bg: palette.indigo[100], fg: palette.indigo[800] },
};

/** Callout boxes (banners) — background + border. */
export const callouts = {
  warning: { bg: palette.amber[100], border: palette.amber[200] },
  danger: { bg: palette.red[100], border: palette.red[200] },
} as const;

/** Controls 8, cards and popups 12, large panels 16; buttons, tags and chips are pills. */
export const radii = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

/** Spacing steps (4px grid): every gap and padding in the apps comes from this scale. */
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

export const typography = {
  fontFamily:
    "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  fontSize: 14,
  /** Page title, card title, table header and caption sizes. */
  pageTitle: 28,
  sectionTitle: 17,
  tableHeader: 14,
  caption: 12,
} as const;

/** Elevation: cards barely lift, popups and drawers float. */
export const shadows = {
  card: '0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.04)',
  /** Secondary button: a hairline bottom edge so it reads as pressable. */
  button: '0 1px 2px rgba(16, 24, 40, 0.08)',
  raised: '0 4px 12px -2px rgba(16, 24, 40, 0.10), 0 2px 4px -2px rgba(16, 24, 40, 0.06)',
  overlay: '0 12px 32px -4px rgba(16, 24, 40, 0.16), 0 4px 8px -4px rgba(16, 24, 40, 0.08)',
} as const;
