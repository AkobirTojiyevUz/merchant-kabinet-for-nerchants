/**
 * Raw colour values. Nothing in the apps references these directly: they are mapped to
 * semantic roles in `semantic.ts` and `brands.ts`.
 *
 * Every text colour is checked against the surfaces it sits on (WCAG AA: 4.5:1 for text,
 * 3:1 for control boundaries) — `ink` and the tone foregrounds all pass on white and on `gray[100]`.
 */
export const palette = {
  white: '#FFFFFF',

  /** Text greys: 900 body (16.9:1), 700 labels (12.3:1), 600 secondary (7.7:1), 500 hints (6.1:1; 5.2:1 on the canvas). */
  ink: { 900: '#1A1D24', 700: '#2F3542', 600: '#4B5363', 500: '#5A6273' },
  /** Surfaces and lines: 50 row hover, 75 table header, 100 page canvas (white cards stand off it), 200 dividers, 300 card outline, 350 button outline, 400 input border (3.1:1). */
  gray: {
    50: '#F8F9FC',
    75: '#F3F5FA',
    100: '#F0F2F7',
    150: '#E2E6EC',
    200: '#E6E9F0',
    250: '#D5DAE2',
    300: '#D9DEE8',
    350: '#B9C0CB',
    400: '#8C94A2',
  },

  blue: {
    50: '#EEF3FF',
    100: '#E6EEFF',
    150: '#DCE6FF',
    175: '#E1E9FF',
    200: '#C9D8FF',
    500: '#1652F0',
    600: '#0E3FC4',
    700: '#1340B8',
    800: '#0B2E8F',
    ring: 'rgba(22, 82, 240, 0.2)',
    /** Large brand surfaces (sign-in panel, home hero). */
    hero: '#0F328F',
    /** Dark theme: white on 500 is 4.4:1; `ink` on `tint` 8.9:1; `link` on the dark card 7.6:1. */
    night: {
      500: '#3D6FF5',
      400: '#5A86F7',
      soft: '#16203A',
      tint: '#1A2A4D',
      tintStrong: '#21366A',
      ink: '#B9CCFF',
      link: '#8FB0FF',
      linkHover: '#B9CCFF',
      ring: 'rgba(90, 134, 247, 0.35)',
      hero: '#162A5C',
    },
  },

  /** Admin brand (Uzcard staff): white on 500 is 7.1:1, 700 on the 150/175 tints 8.4–9.1:1. */
  violet: {
    50: '#F7F3FF',
    150: '#E7DDFB',
    /** The current item of the side menu: a step deeper than the tints; 700 on it is 7.9:1. */
    200: '#D9C8FA',
    175: '#EEE7FD',
    500: '#6D28D9',
    600: '#5B21B6',
    700: '#4C1D95',
    800: '#3B1575',
    ring: 'rgba(109, 40, 217, 0.2)',
    /** Large brand surfaces (sign-in panel). */
    hero: '#3B1575',
    /** Dark theme: white on 500 is 4.2:1; `ink` on `tint` 9.6:1; `link` on the dark card 8.0:1. */
    night: {
      500: '#8B5CF6',
      400: '#A07BF8',
      soft: '#1F1633',
      tint: '#2A1D47',
      tintStrong: '#35245A',
      nav: '#442D78',
      ink: '#D4C2FF',
      link: '#C4A8FF',
      linkHover: '#DCCBFF',
      ring: 'rgba(160, 123, 248, 0.35)',
      hero: '#271548',
    },
  },

  /**
   * Dark theme surfaces and lines: 950 page canvas, 900 cards, 850 popups and table header,
   * 825 row hover, 800 pressed, 700 dividers, 675 header line, 650 card outline,
   * 600 button outline, 500 input border (3.7:1 on a card).
   */
  night: {
    950: '#0B0E14',
    900: '#141922',
    850: '#1C222D',
    825: '#191F29',
    800: '#262C37',
    700: '#262D39',
    675: '#333A46',
    650: '#313948',
    600: '#4A5262',
    500: '#6B7485',
  },
  /** Dark theme text on a card: 50 body (15.6:1), 100 labels (12.1:1), 200 secondary (8.4:1), 300 hints (5.9:1). */
  mist: { 50: '#E8EBF0', 100: '#CDD2DB', 200: '#A9B0BC', 300: '#8C94A2' },
  /** Dark theme feedback colours: readable as text on a dark card, white still reads on `danger`. */
  signal: { danger: '#E5484D', dangerText: '#FF8A80', success: '#3FBF7F', warning: '#E0A43A' },
  /** Dark theme status pills: a deep fill of the tone with light text, 7–10:1 on its pill. */
  toneNight: {
    green: { bg: '#123A26', fg: '#7EE2A8' },
    amber: { bg: '#3D2E0A', fg: '#F5CF6B' },
    red: { bg: '#451A17', fg: '#FF9B92' },
    orange: { bg: '#45230F', fg: '#FFB088' },
    slate: { bg: '#2A303B', fg: '#CDD2DB' },
    indigo: { bg: '#272255', fg: '#B9B0FF' },
  },
  /** Dark theme banners: a tinted card with a visible edge. */
  calloutNight: {
    amber: { bg: '#2B2210', border: '#5C4715' },
    red: { bg: '#2E1513', border: '#6B2A24' },
  },

  /**
   * Section colours: `bg` a tint, `fg` text on it (6.5:1 or more), `icon` a full colour for a glyph on
   * a card (4.5:1 or more on it).
   */
  hue: {
    violet: { bg: '#E7DDFB', fg: '#4C1D95', icon: '#6D28D9' },
    blue: { bg: '#DCE6FF', fg: '#1340B8', icon: '#1652F0' },
    green: { bg: '#D1F0DD', fg: '#0A6634', icon: '#0F7F47' },
    amber: { bg: '#FFE7AD', fg: '#6B4500', icon: '#B45309' },
    rose: { bg: '#FDD9E6', fg: '#8E1549', icon: '#CF1F68' },
    teal: { bg: '#CDEFEC', fg: '#0B5450', icon: '#0E7C76' },
    orange: { bg: '#FFDDC7', fg: '#8A2F04', icon: '#C2410C' },
  },
  hueNight: {
    violet: { bg: '#35245A', fg: '#D4C2FF', icon: '#B69AFF' },
    blue: { bg: '#21366A', fg: '#B9CCFF', icon: '#8FB0FF' },
    green: { bg: '#123A26', fg: '#7EE2A8', icon: '#4CCB88' },
    amber: { bg: '#3D2E0A', fg: '#F5CF6B', icon: '#E8B23F' },
    rose: { bg: '#4A1730', fg: '#FFA9C7', icon: '#F67FAE' },
    teal: { bg: '#0E3B38', fg: '#7FE0D8', icon: '#3FC6BC' },
    orange: { bg: '#45230F', fg: '#FFB088', icon: '#FB9A5B' },
  },

  green: { 50: '#E3F4EA', 100: '#D1F0DD', 700: '#0B6B3A', 800: '#0A6634' },
  amber: {
    50: '#FFF3D6',
    100: '#FFF8E6',
    150: '#FFE7AD',
    200: '#F5DFA6',
    600: '#B7791F',
    800: '#7A4F00',
    900: '#6B4500',
  },
  red: {
    50: '#FDE7E5',
    100: '#FEF1F0',
    150: '#FDD9D5',
    200: '#F3C1BC',
    500: '#E5484D',
    600: '#C4231A',
    700: '#A8190F',
    800: '#9E140B',
  },
  orange: { 100: '#FFDDC7', 800: '#963204' },
  indigo: { 100: '#E2DEFD', 800: '#4030A6' },
  slate: { 200: '#E2E6EC', 800: '#363E4E' },
} as const;
