import { useEffect } from 'react';
import { useNow } from '../app/useNow';
import { Button } from '../ui/Button';
import styles from './HandoverScreen.module.css';
import { useSettled } from '../ui/useSettled';

// The longest name that stays on one line of a phone at the large size.
const SHORT_NAME_LENGTH = 6;

interface HandoverScreenProps {
  name: string;
  playerNumber: number;
  playerCount: number;
  endsAt: number;
  onDone: () => void;
}

export function HandoverScreen({
  name,
  playerNumber,
  playerCount,
  endsAt,
  onDone,
}: HandoverScreenProps) {
  const now = useNow();
  const settled = useSettled();
  const secondsLeft = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (now >= endsAt) onDone();
  }, [now, endsAt, onDone]);

  return (
    <main className={styles.screen}>
      <p className={styles.position}>
        Player {playerNumber} of {playerCount}
      </p>
      <svg aria-hidden="true" className={styles.arrow} width="104" height="104">
        <rect width="104" height="104" rx="8" />
        <path d="M20 52h60M54 24l28 28-28 28" />
      </svg>
      <div>
        <p className={styles.pass}>Pass the phone to</p>
        <h1 className={name.length > SHORT_NAME_LENGTH ? styles.longName : styles.name}>{name}</h1>
      </div>
      <p className={styles.countdown}>
        <span className={styles.seconds}>{secondsLeft}</span> seconds to hand it over
      </p>
      <Button
        look="main"
        aria-disabled={!settled}
        onClick={() => {
          if (settled) onDone();
        }}
      >
        I am {name}, I have it
      </Button>
    </main>
  );
}
