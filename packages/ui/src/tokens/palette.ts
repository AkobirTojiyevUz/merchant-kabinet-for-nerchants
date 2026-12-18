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
    50: '#F5F7FA',
    75: '#EEF1F6',
    100: '#E9ECF1',
    150: '#E2E6EC',
    200: '#E1E5EB',
    250: '#D5DAE2',
    300: '#C8CED8',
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
