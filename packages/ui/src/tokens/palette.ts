/**
 * Raw colour values taken from the approved UZCARD Merchant prototype.
 * Nothing in the apps references these directly — they are mapped to
 * semantic roles in `semantic.ts` and `brands.ts`.
 */
export const palette = {
  white: '#FFFFFF',

  ink: { 900: '#0F1B2D', 700: '#33415C', 500: '#5B6677', 400: '#8A94A6' },
  slate: { 50: '#F8FAFC', 100: '#F4F6FA', 150: '#EEF1F5', 200: '#E3E8EF', 300: '#D3DAE4', 600: '#4A5568' },

  blue: { 50: '#EEF3FF', 100: '#E6EEFF', 500: '#1652F0', 600: '#0E3FC4', 700: '#1442C0', 800: '#0B2E8F' },
  navy: { 700: '#16274A', 800: '#0B1A33', text: '#C5D0E2', muted: '#8C9BB5' },

  violet: { 50: '#F7F3FF', 100: '#EDE7FB', 500: '#6D28D9', 600: '#5B21B6', 700: '#4C1D95' },
  plum: { 800: '#2A1250', 900: '#1C0F38', text: '#D6CCF0', muted: '#A99BD0' },

  green: { 50: '#E3F4EA', 700: '#0B6B3A' },
  amber: { 50: '#FFF3D6', 100: '#FFF8E6', 200: '#F5DFA6', 600: '#B7791F', 800: '#7A4F00' },
  red: { 50: '#FDE7E5', 100: '#FEF1F0', 200: '#F3C1BC', 500: '#E5484D', 600: '#C4231A', 700: '#A8190F' },
  orange: { 50: '#FFE9DC', 700: '#A33806' },
  indigo: { 50: '#ECEAFE', 700: '#4B3BB0' },
} as const;
