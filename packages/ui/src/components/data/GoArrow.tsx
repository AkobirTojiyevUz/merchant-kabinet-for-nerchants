import { RightOutlined } from '@ant-design/icons';
import type { MouseEvent } from 'react';
import styles from './data.module.css';

const HOVER_RATE = 2.4;

/** Speeds up the running animation instead of restarting it, so the arrow never jumps. */
const setRate = (rate: number) => (e: MouseEvent<HTMLElement>) =>
  e.currentTarget
    .getAnimations({ subtree: true })
    .filter((a) => a instanceof CSSAnimation)
    .forEach((a) => a.updatePlaybackRate(rate));

/** Spread on the clickable element around a `GoArrow`: under the pointer the arrow moves faster. */
export const goArrowMotion = { onMouseEnter: setRate(HOVER_RATE), onMouseLeave: setRate(1) };

/**
 * «Opens a section»: a bordered arrow on a clickable card. Decorative, the card itself is the control.
 * Colours come from `--go-*`, so a card on a coloured surface can set its own.
 */
export function GoArrow() {
  return (
    <span className={styles.go} aria-hidden>
      <RightOutlined className={styles.goGlyph} />
    </span>
  );
}
