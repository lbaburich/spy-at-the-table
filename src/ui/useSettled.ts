import { useEffect, useState } from 'react';

const SETTLE_MS = 500;

/**
 * False for the first moment of a screen. A tap meant for the screen before, such as the second
 * half of a double tap or a tap as a countdown ran out, must not press a button on this one.
 * A screen with two views passes the one it shows, so that each change of view counts.
 */
export function useSettled(view: unknown = null): boolean {
  const [settledView, setSettledView] = useState<{ view: unknown } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettledView({ view });
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [view]);

  return settledView !== null && settledView.view === view;
}
