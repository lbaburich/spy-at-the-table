import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import styles from './AccuseScreen.module.css';

interface AccuseScreenProps {
  onShowAnswer: () => void;
}

// It gets neither the spy nor the location, so that it cannot show them.
export function AccuseScreen({ onShowAnswer }: AccuseScreenProps) {
  const settled = useSettled();

  return (
    <main className={styles.screen}>
      <h1 className={styles.heading}>Who is the spy?</h1>
      <p>Take turns to accuse one player. Everyone except the accused has to agree.</p>
      <p>No agreement after a full circle? The spy wins.</p>
      <Button
        look="main"
        className={styles.show}
        aria-disabled={!settled}
        onClick={() => {
          if (settled) onShowAnswer();
        }}
      >
        Show the answer
      </Button>
    </main>
  );
}
