import { tonesFor, type Brand } from '../tokens/brands';
import { callouts, neutral, radii } from '../tokens/semantic';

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

  return `:root{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`;
}
