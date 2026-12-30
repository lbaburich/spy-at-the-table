import { useEffect } from 'react';

/** Keeps the screen from turning off while `active`, where the browser can do that. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;

    let lock: WakeLockSentinel | undefined;
    let over = false;

    async function request() {
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (over) await granted.release();
        else lock = granted;
      } catch {
        // Refused, for example to save battery. The clock is right even if the screen turns off.
      }
    }

    // The browser lets go of the lock when the page is hidden.
    function requestAgain() {
      if (document.visibilityState === 'visible') void request();
    }

    void request();
    document.addEventListener('visibilitychange', requestAgain);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', requestAgain);
      void lock?.release();
    };
  }, [active]);
}
