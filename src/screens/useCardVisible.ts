import { type KeyboardEvent, type PointerEvent, useEffect, useEffectEvent, useState } from 'react';
import { flushSync } from 'react-dom';

const SHOW_MS = 5000;
const MAIN_BUTTON = 0;
const MAIN_BUTTON_PRESSED = 1; // a bit in event.buttons

type ShownBy = 'timer' | 'space' | { pointerId: number };

/**
 * Whether the card may be seen now, and the ways to show it. This stays in the screen and never
 * goes into Game, where it could be saved. `onHide` is called each time the card hides.
 */
export function useCardVisible(onHide: () => void) {
  // An object, so that a second press of the 5 second option is a new value and a new 5 seconds.
  const [shown, setShown] = useState<{ by: ShownBy } | null>(null);
  const held = shown !== null && shown.by !== 'timer';

  function hide() {
    if (shown === null) return;
    setShown(null);
    onHide();
  }

  // An effect event, so that a new `onHide` can't start the 5 seconds again.
  const hideNow = useEffectEvent(() => {
    // The browser may freeze or photograph the page right after it loses focus or is hidden.
    flushSync(hide);
  });

  useEffect(() => {
    if (shown === null) return;

    const timer = shown.by === 'timer' ? setTimeout(hideNow, SHOW_MS) : undefined;
    window.addEventListener('blur', hideNow);
    window.addEventListener('pagehide', hideNow);
    document.addEventListener('visibilitychange', hideNow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('blur', hideNow);
      window.removeEventListener('pagehide', hideNow);
      document.removeEventListener('visibilitychange', hideNow);
    };
  }, [shown]);

  function endPointer({ pointerId }: PointerEvent) {
    if (held && typeof shown.by === 'object' && shown.by.pointerId === pointerId) hide();
  }

  function endSpace() {
    if (shown?.by === 'space') hide();
  }

  const holdProps = {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (held || event.button !== MAIN_BUTTON) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      setShown({ by: { pointerId: event.pointerId } });
    },
    onPointerMove: (event: PointerEvent) => {
      // While another mouse button is down, letting go of the main one sends no pointerup.
      if ((event.buttons & MAIN_BUTTON_PRESSED) === 0) endPointer(event);
    },
    onPointerUp: endPointer,
    onPointerCancel: endPointer,
    onLostPointerCapture: endPointer,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      // A repeat may come from a key that was pressed on the screen before.
      if (!held && !event.repeat) setShown({ by: 'space' });
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (event.key === ' ') endSpace();
    },
    // Without focus, the button would never hear that the space bar was let go.
    onBlur: endSpace,
  };

  function showForAMoment() {
    if (!held) setShown({ by: 'timer' });
  }

  return { visible: shown !== null, held, holdProps, showForAMoment };
}
