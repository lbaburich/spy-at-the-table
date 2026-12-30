import { Button } from '../ui/Button';
import styles from './CardScreen.module.css';
import { useSettled } from '../ui/useSettled';

interface CardScreenProps {
  name: string;
  playerNumber: number;
  playerCount: number;
  onPassOn: () => void;
}

export function CardScreen({ name, playerNumber, playerCount, onPassOn }: CardScreenProps) {
  const settled = useSettled();

  return (
    <main className={styles.screen}>
      <div className={styles.text}>
        <p>
          Player {playerNumber} of {playerCount}
        </p>
        <h1 className={styles.heading}>{name}, only you should be looking</h1>
        <p className={styles.phoneOnly}>
          Your card shows while you hold the button. Let go and it hides.
        </p>
        <p className={styles.pcOnly}>
          Everyone else, turn away. Hold the button or the space bar to see your card.
        </p>
      </div>
      <div className={styles.actions}>
        {/* A stand-in until the card can be seen. It lets the order be tried. */}
        <Button
          look="outline"
          aria-disabled={!settled}
          onClick={() => {
            if (settled) onPassOn();
          }}
        >
          Pass on
        </Button>
      </div>
    </main>
  );
}
