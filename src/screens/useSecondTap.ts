import { type MouseEvent, useRef } from 'react';

const DOUBLE_TAP_MS = 500;
const DOUBLE_TAP_PX = 40;

/**
 * Tells whether a click is the second half of a double tap. The first tap moves the list, so the
 * second one can land on a button that was not there before. The browser's own click count is no
 * help: on many phones it stays 1.
 */
export function useSecondTap() {
  const last = useRef({ time: -Infinity, x: 0, y: 0 });

  return ({ detail, timeStamp, clientX, clientY }: MouseEvent) => {
    // A click made by a key press counts no mouse clicks, and has no place on the screen.
    if (detail === 0) return false;

    const { time, x, y } = last.current;
    last.current = { time: timeStamp, x: clientX, y: clientY };
    return timeStamp - time < DOUBLE_TAP_MS && Math.hypot(clientX - x, clientY - y) < DOUBLE_TAP_PX;
  };
}
