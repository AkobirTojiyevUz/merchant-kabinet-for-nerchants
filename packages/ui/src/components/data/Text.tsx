import type { CSSProperties, ReactNode } from 'react';
import styles from './data.module.css';

/** Secondary small line: meta under a name, hints, timestamps. Readable on white and on the canvas. */
export function Caption({ children, style }: { children?: ReactNode; style?: CSSProperties }) {
  return (
    <span className={styles.caption} style={style}>
      {children}
    </span>
  );
}

/** Table cell / list row with a main line and a caption under it, e.g. a branch name over its address. */
export function CellText({
  primary,
  secondary,
  strong,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
  strong?: boolean;
}) {
  return (
    <span className={styles.cell}>
      <span className={strong ? styles.cellStrong : styles.cellMain}>{primary}</span>
      {secondary && <Caption>{secondary}</Caption>}
    </span>
  );
}
