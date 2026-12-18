import { tonesFor, type Brand } from '../tokens/brands';
import { callouts, neutral, radii, shadows, space, typography } from '../tokens/semantic';
import { HEADER_HEIGHT } from './createTheme';

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Exposes tokens as CSS custom properties (`--brand-primary`, `--tone-success-bg`, …)
 * so plain CSS modules stay in sync with the antd theme.
 */
export function cssVariables(brand: Brand): string {
  const vars: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(brand)) {
    if (typeof value === 'string' && key !== 'name') vars[`--brand-${kebab(key)}`] = value;
  }
  for (const [key, value] of Object.entries(neutral)) vars[`--color-${kebab(key)}`] = value;
  for (const [tone, { bg, fg }] of Object.entries(tonesFor(brand))) {
    vars[`--tone-${tone}-bg`] = bg;
    vars[`--tone-${tone}-fg`] = fg;
  }
  for (const [kind, { bg, border }] of Object.entries(callouts)) {
    vars[`--callout-${kind}-bg`] = bg;
    vars[`--callout-${kind}-border`] = border;
  }
  for (const [key, value] of Object.entries(radii)) vars[`--radius-${key}`] = `${value}px`;
  for (const [key, value] of Object.entries(shadows)) vars[`--shadow-${key}`] = value;
  for (const [key, value] of Object.entries(space)) vars[`--space-${key}`] = `${value}px`;
  vars['--header-height'] = `${HEADER_HEIGHT}px`;
  vars['--font-page-title'] = `${typography.pageTitle}px`;
  vars['--font-family'] = typography.fontFamily;

  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`;
}
