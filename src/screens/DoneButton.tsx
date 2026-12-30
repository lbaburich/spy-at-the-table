import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import styles from './CardScreen.module.css';

interface DoneButtonProps {
  /** Null for the last player. */
  nextName: string | null;
  onDone: () => void;
}

/** Appears where the hold button was, so it ignores a second tap that was meant for that one. */
export function DoneButton({ nextName, onDone }: DoneButtonProps) {
  const settled = useSettled();

  return (
    <Button
      look="dark"
      className={styles.done}
      aria-disabled={!settled}
      onClick={() => {
        if (settled) onDone();
      }}
    >
      {nextName === null ? (
        'Done, start the round'
      ) : (
        <>
          <span className={styles.phoneOnly}>Done, pass to {nextName}</span>
          <span className={styles.pcOnly}>Done, call {nextName}</span>
        </>
      )}
    </Button>
  );
}
