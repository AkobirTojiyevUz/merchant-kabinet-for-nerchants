import { createContext, type CSSProperties, type ReactNode } from 'react';
import type { Hue } from '../tokens/semantic';

/** Makes `--hue-bg`, `--hue-fg` and `--hue-icon` the colours of the given hue for the element and what is in it. */
export const hueStyle = (hue: Hue) =>
  ({
    '--hue-bg': `var(--hue-${hue}-bg)`,
    '--hue-fg': `var(--hue-${hue}-fg)`,
    '--hue-icon': `var(--hue-${hue}-icon)`,
  }) as CSSProperties;

/** Icon and colour of the open menu section: the page title repeats them. */
export const SectionMark = createContext<{ icon: ReactNode; hue: Hue } | null>(null);
