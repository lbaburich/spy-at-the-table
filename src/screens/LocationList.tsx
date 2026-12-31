import { LOCATIONS } from '../game/locations';
import { Button } from '../ui/Button';
import styles from './LocationList.module.css';

interface LocationListProps {
  time: string;
  /** True when a phone shows the list in place of the clock. */
  open: boolean;
  /** False in the moment after the list opens. */
  canClose: boolean;
  onClose: () => void;
}

/** Every location, the same way: the list must give nothing away. */
export function LocationList({ time, open, canClose, onClose }: LocationListProps) {
  return (
    <section
      className={`${styles.list ?? ''} ${open ? (styles.open ?? '') : ''}`}
      aria-labelledby="all-locations"
    >
      <div className={styles.head}>
        <h2 id="all-locations">All locations</h2>
        <p role="timer" className={styles.time}>
          {time}
        </p>
      </div>
      <p className={styles.why}>Anyone can open this, so opening it gives nothing away.</p>
      <ul>
        {LOCATIONS.map((location) => (
          <li key={location}>{location}</li>
        ))}
      </ul>
      {open && (
        <Button
          autoFocus
          look="main"
          className={styles.back}
          aria-disabled={!canClose}
          onClick={() => {
            if (canClose) onClose();
          }}
        >
          Back to the timer
        </Button>
      )}
    </section>
  );
}
