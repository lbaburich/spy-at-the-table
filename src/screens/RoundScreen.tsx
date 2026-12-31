import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNow } from '../app/useNow';
import { timeLeft } from '../game/clock';
import type { Clock } from '../game/types';
import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import { LocationList } from './LocationList';
import styles from './RoundScreen.module.css';
import { useWakeLock } from './useWakeLock';

const SHORT_TIME_LENGTH = 4; // such as "7:42"

/** As m:ss, rounded up, so that 0:00 shows only when no time is left. */
function format(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}

interface RoundScreenProps {
  firstAsker: string;
  clock: Clock;
  onPause: () => void;
  onResume: () => void;
  onEndRound: () => void;
}

export function RoundScreen({
  firstAsker,
  clock,
  onPause,
  onResume,
  onEndRound,
}: RoundScreenProps) {
  const now = useNow();
  const [listOpen, setListOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const settled = useSettled(listOpen);
  const left = timeLeft(clock, now);
  const paused = clock.endsAt === null;
  const time = format(left);

  useWakeLock(!paused);

  useEffect(() => {
    if (left === 0) onEndRound();
  }, [left, onEndRound]);

  return (
    <main className={`${styles.screen ?? ''} ${listOpen ? (styles.listOpen ?? '') : ''}`}>
      <div className={styles.round}>
        <p className={styles.tip}>Put the phone where everyone can see it</p>
        <div className={styles.text}>
          <p
            role="timer"
            className={time.length > SHORT_TIME_LENGTH ? styles.longTime : styles.time}
          >
            {time}
          </p>
          <h1 className={styles.asks}>{firstAsker} asks first</h1>
          <p className={styles.how}>
            Ask one player a question. Whoever answers asks next, but not the player who just asked
            them.
          </p>
          <p className={styles.spy}>
            Spy, you can stop the clock at any time and name the location.
          </p>
        </div>
        <div className={styles.actions}>
          <div className={styles.pair}>
            <Button
              look="panel"
              aria-disabled={!settled}
              onClick={() => {
                if (!settled) return;
                if (paused) onResume();
                else onPause();
              }}
            >
              {paused ? 'Continue' : 'Pause'}
            </Button>
            <Button
              ref={opener}
              look="panel"
              className={styles.phoneOnly}
              aria-disabled={!settled}
              onClick={() => {
                if (settled) setListOpen(true);
              }}
            >
              All locations
            </Button>
          </div>
          <Button
            look="main"
            aria-disabled={!settled}
            onClick={() => {
              if (settled) onEndRound();
            }}
          >
            End the round
          </Button>
        </div>
      </div>
      <LocationList
        time={time}
        open={listOpen}
        canClose={settled}
        onClose={() => {
          // The button that opened the list must be on the screen before it can take the focus.
          flushSync(() => {
            setListOpen(false);
          });
          opener.current?.focus();
        }}
      />
    </main>
  );
}
