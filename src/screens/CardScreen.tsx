import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import { Card } from './Card';
import styles from './CardScreen.module.css';
import { DoneButton } from './DoneButton';
import { useCardVisible } from './useCardVisible';

interface CardScreenProps {
  name: string;
  playerNumber: number;
  playerCount: number;
  /** Null for the spy. */
  location: string | null;
  /** Null for the last player. */
  nextName: string | null;
  hasLooked: boolean;
  onLooked: () => void;
  onPassOn: () => void;
}

export function CardScreen({
  name,
  playerNumber,
  playerCount,
  location,
  nextName,
  hasLooked,
  onLooked,
  onPassOn,
}: CardScreenProps) {
  const settled = useSettled();
  const { visible, held, holdProps, showForAMoment } = useCardVisible(onLooked);
  const large = visible || !hasLooked;

  return (
    <main
      className={`${styles.screen ?? ''} ${visible ? (styles.open ?? '') : ''}`}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      {visible ? (
        <Card location={location} />
      ) : (
        <div className={styles.text}>
          <p>
            Player {playerNumber} of {playerCount}
          </p>
          <h1 className={styles.heading}>
            {hasLooked ? (
              <>
                <span className={styles.phoneOnly}>Got it, {name}?</span>
                <span className={styles.pcOnly}>{name}, only you should be looking</span>
              </>
            ) : (
              <>{name}, only you should be looking</>
            )}
          </h1>
          <p className={`${styles.phoneOnly ?? ''} ${styles.hint ?? ''}`}>
            {hasLooked
              ? 'Once you pass the phone on, you cannot look again this round.'
              : 'Your card shows while you hold the button. Let go and it hides.'}
          </p>
          <p className={styles.pcOnly}>
            Everyone else, turn away. Hold the button or the space bar to see your card.
          </p>
        </div>
      )}
      <div className={styles.actions}>
        <Button
          autoFocus
          look={large ? 'dark' : 'outline'}
          className={`${styles.hold ?? ''} ${large ? (styles.large ?? '') : ''}`}
          {...holdProps}
        >
          {held ? (
            'Let go to hide'
          ) : hasLooked ? (
            <>
              <span className={styles.phoneOnly}>Hold to look again</span>
              <span className={styles.pcOnly}>Hold to see your card</span>
            </>
          ) : (
            'Hold to see your card'
          )}
        </Button>
        {!visible && hasLooked && <DoneButton nextName={nextName} onDone={onPassOn} />}
        {/* Last, so it stays in place: a second tap after letting go must not show the card. */}
        <Button
          look="text"
          aria-disabled={!settled}
          onClick={() => {
            if (settled) showForAMoment();
          }}
        >
          Can&apos;t hold? Show it for 5 seconds
        </Button>
      </div>
    </main>
  );
}
