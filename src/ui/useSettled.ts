import { useEffect, useState } from 'react';

const SETTLE_MS = 500;

/**
 * False for the first moment of a screen. A tap meant for the screen before, such as the second
 * half of a double tap or a tap as a countdown ran out, must not press a button on this one.
 */
export function useSettled(): boolean {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(true);
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return settled;
}
