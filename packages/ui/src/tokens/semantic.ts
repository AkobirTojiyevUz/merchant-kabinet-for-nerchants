import { palette } from './palette';

/** Light or dark: every colour role below has one value per mode. */
export type ThemeMode = 'light' | 'dark';

const neutralLight = {
  /** Body text and headings. */
  text: palette.ink[900],
  /** Form labels, table header text, nav items. */
  textStrong: palette.ink[700],
  /** Descriptions, secondary cell lines. */
  textMuted: palette.ink[600],
  /** Hints, placeholders, timestamps — still readable on the canvas. */
  textSubtle: palette.ink[500],
  /** Text and icons on a solid brand or danger fill: white in both modes. */
  onPrimary: palette.white,
  surface: palette.white,
  /** Popups, dropdowns, modals: one step above the card in the dark theme. */
  surfaceRaised: palette.white,
  /** Table header, read-only blocks inside a card. */
  surfaceAlt: palette.gray[75],
  /** Row hover. */
  surfaceHover: palette.gray[50],
  /** Pressed / selected neutral fill. */
  surfacePressed: palette.gray[150],
  /** Page background: a clear step darker than white, so cards and controls stand off it. */
  canvas: palette.gray[100],
  /** Tooltip background, under white text. */
  tooltip: palette.ink[900],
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
};

export type Neutral = Record<keyof typeof neutralLight, string>;

/** Same roles on a dark canvas: cards are lighter than the page, lines and text keep their contrast. */
const neutralDark: Neutral = {
  text: palette.mist[50],
  textStrong: palette.mist[100],
  textMuted: palette.mist[200],
  textSubtle: palette.mist[300],
  onPrimary: palette.white,
  surface: palette.night[900],
  surfaceRaised: palette.night[850],
  surfaceAlt: palette.night[850],
  surfaceHover: palette.night[825],
  surfacePressed: palette.night[800],
  canvas: palette.night[950],
  tooltip: palette.night[650],
  border: palette.night[700],
  borderHeader: palette.night[675],
  borderCard: palette.night[650],
  borderButton: palette.night[600],
  borderStrong: palette.night[500],
  danger: palette.signal.danger,
  dangerText: palette.signal.dangerText,
  success: palette.signal.success,
  warning: palette.signal.warning,
  counter: palette.red[500],
};

/** Brand-independent roles: text, surfaces, borders, feedback colours. */
export const neutralFor = (mode: ThemeMode): Neutral => (mode === 'dark' ? neutralDark : neutralLight);

export type Tone = 'success' | 'warning' | 'danger' | 'error' | 'neutral' | 'info' | 'suspended';

export interface ToneColors {
  bg: string;
  fg: string;
}

type BaseTones = Record<Exclude<Tone, 'info'>, ToneColors>;

/**
 * Status pill colours: saturated enough to read as a colour on a white row (not a grey smudge),
 * text 5.8–8.6:1 on its pill. `info` follows the brand, so it is filled in per brand.
 */
const tonesLight: BaseTones = {
  success: { bg: palette.green[100], fg: palette.green[800] },
  warning: { bg: palette.amber[150], fg: palette.amber[900] },
  danger: { bg: palette.red[150], fg: palette.red[800] },
  error: { bg: palette.orange[100], fg: palette.orange[800] },
  neutral: { bg: palette.slate[200], fg: palette.slate[800] },
  suspended: { bg: palette.indigo[100], fg: palette.indigo[800] },
};

const tonesDark: BaseTones = {
  success: palette.toneNight.green,
  warning: palette.toneNight.amber,
  danger: palette.toneNight.red,
  error: palette.toneNight.orange,
  neutral: palette.toneNight.slate,
  suspended: palette.toneNight.indigo,
};

export const baseTonesFor = (mode: ThemeMode): BaseTones => (mode === 'dark' ? tonesDark : tonesLight);

interface Callout {
  bg: string;
  border: string;
}

/** Callout boxes (banners) — background + border. */
export const calloutsFor = (mode: ThemeMode): Record<'warning' | 'danger', Callout> =>
  mode === 'dark'
    ? { warning: palette.calloutNight.amber, danger: palette.calloutNight.red }
    : {
        warning: { bg: palette.amber[100], border: palette.amber[200] },
        danger: { bg: palette.red[100], border: palette.red[200] },
      };

/** Colour of a section or of a figure: tells places apart, never a state (states have tones). */
export type Hue = keyof typeof palette.hue;

export const huesFor = (mode: ThemeMode): Record<Hue, Record<'bg' | 'fg' | 'icon', string>> =>
  mode === 'dark' ? palette.hueNight : palette.hue;

/** Controls 10, tags 8, cards and popups 12, large panels 16; only counters are pills. */
export const radii = { xs: 5, tag: 8, sm: 10, md: 12, lg: 16, xl: 20, pill: 999 } as const;

/** Spacing steps (4px grid): every gap and padding in the apps comes from this scale. */
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

export const typography = {
  fontFamily:
    "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  fontSize: 14,
  /** Page title, card title, table header and caption sizes. */
  pageTitle: 24,
  sectionTitle: 16,
  tableHeader: 14,
  caption: 12,
} as const;

/** `button` gives a secondary button its hairline bottom edge; `sticky` sits under a sticky table header. */
type Shadows = Record<'card' | 'button' | 'raised' | 'overlay' | 'sticky', string>;

/** Elevation: cards barely lift, popups and drawers float. On a dark canvas the shadow is deeper to still show. */
export const shadowsFor = (mode: ThemeMode): Shadows =>
  mode === 'dark'
    ? {
        card: 'inset 0 1px 0 rgba(255, 255, 255, 0.03), 0 1px 2px rgba(0, 0, 0, 0.4)',
        button: '0 1px 2px rgba(0, 0, 0, 0.45)',
        raised: '0 4px 12px -2px rgba(0, 0, 0, 0.5), 0 2px 4px -2px rgba(0, 0, 0, 0.4)',
        overlay: '0 12px 32px -4px rgba(0, 0, 0, 0.6), 0 4px 8px -4px rgba(0, 0, 0, 0.4)',
        sticky: '0 6px 10px -8px rgba(0, 0, 0, 0.7)',
      }
    : {
        card: '0 1px 2px rgba(16, 24, 40, 0.05)',
        button: '0 1px 2px rgba(16, 24, 40, 0.08)',
        raised: '0 2px 4px -2px rgba(16, 24, 40, 0.06), 0 16px 32px -12px rgba(16, 24, 40, 0.16)',
        overlay: '0 12px 32px -4px rgba(16, 24, 40, 0.16), 0 4px 8px -4px rgba(16, 24, 40, 0.08)',
        sticky: '0 6px 10px -8px rgba(16, 24, 40, 0.25)',
      };
