import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import styles from './AnswerScreen.module.css';

// The longest name that stays on one line of a phone at the large size.
const SHORT_NAME_LENGTH = 6;
// The longest word of a location that fits on one line of a phone at the large size.
const SHORT_WORD_LENGTH = 10;

interface AnswerScreenProps {
  spy: string;
  location: string;
  onPlayAgain: () => void;
  onChangePlayers: () => void;
}

export function AnswerScreen({ spy, location, onPlayAgain, onChangePlayers }: AnswerScreenProps) {
  const settled = useSettled();
  const hasLongWord = location.split(' ').some((word) => word.length > SHORT_WORD_LENGTH);

  return (
    <main className={styles.screen}>
      <div className={styles.spy}>
        <p>The spy was</p>
        <h1 className={spy.length > SHORT_NAME_LENGTH ? styles.longName : styles.name}>{spy}</h1>
      </div>
      <div className={styles.location}>
        <p>The location was</p>
        <p className={`${styles.where ?? ''} ${hasLongWord ? (styles.longWhere ?? '') : ''}`}>
          {location}
        </p>
      </div>
      <div className={styles.actions}>
        <Button
          look="main"
          aria-disabled={!settled}
          onClick={() => {
            if (settled) onPlayAgain();
          }}
        >
          Play again, same players
        </Button>
        <Button
          look="panel"
          aria-disabled={!settled}
          onClick={() => {
            if (settled) onChangePlayers();
          }}
        >
          Change players
        </Button>
      </div>
    </main>
  );
}
