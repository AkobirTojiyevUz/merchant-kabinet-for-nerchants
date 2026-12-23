import { tonesFor, type Brand } from '../tokens/brands';
import {
  calloutsFor,
  huesFor,
  neutralFor,
  radii,
  shadowsFor,
  space,
  typography,
  type ThemeMode,
} from '../tokens/semantic';
import { HEADER_HEIGHT } from './createTheme';

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Exposes tokens as CSS custom properties (`--brand-primary`, `--tone-success-bg`, …)
 * so plain CSS modules stay in sync with the antd theme in either mode.
 */
export function cssVariables(brand: Brand, mode: ThemeMode): string {
  const vars: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(brand)) {
    if (typeof value === 'string') vars[`--brand-${kebab(key)}`] = value;
  }
  for (const [key, value] of Object.entries(neutralFor(mode))) vars[`--color-${kebab(key)}`] = value;
  for (const [tone, { bg, fg }] of Object.entries(tonesFor(brand, mode))) {
    vars[`--tone-${tone}-bg`] = bg;
    vars[`--tone-${tone}-fg`] = fg;
  }
  for (const [kind, { bg, border }] of Object.entries(calloutsFor(mode))) {
    vars[`--callout-${kind}-bg`] = bg;
    vars[`--callout-${kind}-border`] = border;
  }
  for (const [hue, colors] of Object.entries(huesFor(mode)))
    for (const [role, value] of Object.entries(colors)) vars[`--hue-${hue}-${role}`] = value;
  for (const [key, value] of Object.entries(radii)) vars[`--radius-${key}`] = `${value}px`;
  for (const [key, value] of Object.entries(shadowsFor(mode))) vars[`--shadow-${key}`] = value;
  for (const [key, value] of Object.entries(space)) vars[`--space-${key}`] = `${value}px`;
  vars['--header-height'] = `${HEADER_HEIGHT}px`;
  vars['--font-page-title'] = `${typography.pageTitle}px`;
  vars['--font-family'] = typography.fontFamily;
  // native controls, scrollbars and autofill follow the mode too
  vars['color-scheme'] = mode;

  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`;
}
