import { useEffect, useState } from 'react';

/** Seconds left before an action may be repeated; `start` begins the count again. */
export function useCooldown(initial = 0) {
  const [left, setLeft] = useState(initial);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  return { left, start: setLeft };
}
