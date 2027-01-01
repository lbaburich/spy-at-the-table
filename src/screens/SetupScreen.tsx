import { type SubmitEvent, useRef, useState } from 'react';
import { MAX_ROUND_MINUTES, MIN_ROUND_MINUTES } from '../game/game';
import {
  addPlayer,
  type AddPlayerResult,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from '../game/players';
import type { Settings } from '../game/types';
import { Button } from '../ui/Button';
import { useSettled } from '../ui/useSettled';
import styles from './SetupScreen.module.css';
import { useSecondTap } from './useSecondTap';

type Refusal = Extract<AddPlayerResult, { ok: false }>['reason'];

const MESSAGES: Record<Refusal, string> = {
  empty: 'Type a name first.',
  repeated: 'That name is already in the list.',
  full: `${String(MAX_PLAYERS)} players is the most.`,
};

interface SetupScreenProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onStart: () => void;
}

export function SetupScreen({ settings, onChange, onStart }: SetupScreenProps) {
  const [name, setName] = useState('');
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const isSecondTap = useSecondTap();
  const { players, roundMinutes } = settings;
  const tooFew = players.length < MIN_PLAYERS;
  // Names that are there from the start mean the group came from another screen. "Change players"
  // sits where "Start the round" does, so the second half of a double tap must not start a round.
  const [cameBack] = useState(players.length > 0);
  const settled = useSettled();
  const canStart = !cameBack || settled;

  function add(event: SubmitEvent) {
    event.preventDefault();
    const result = addPlayer(players, name);
    if (!result.ok) {
      setRefusal(result.reason);
      return;
    }
    onChange({ ...settings, players: result.players });
    setName('');
    setRefusal(null);
  }

  function remove(removed: string, byKeyboard: boolean) {
    // The focused button goes away with its row. Not after a tap, which would open the keyboard.
    if (byKeyboard) nameField.current?.focus();
    onChange({ ...settings, players: players.filter((player) => player !== removed) });
    setRefusal(null);
  }

  function changeMinutes(step: number) {
    const minutes = Math.min(MAX_ROUND_MINUTES, Math.max(MIN_ROUND_MINUTES, roundMinutes + step));
    onChange({ ...settings, roundMinutes: minutes });
  }

  return (
    <main className={styles.screen}>
      <div className={styles.intro}>
        <h1>Who is playing?</h1>
        <p className={styles.phoneOnly}>3 to 8 players, in the order the phone goes round.</p>
        <p className={styles.pcOnly}>3 to 8 players, in the order they come to the screen.</p>
      </div>

      <div className={styles.roster}>
        {players.length > 0 && (
          <ol className={styles.players}>
            {players.map((player, index) => (
              <li key={player} className={styles.player}>
                <span className={styles.number} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={styles.name}>{player}</span>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove ${player}`}
                  onClick={(event) => {
                    if (isSecondTap(event)) return;
                    // A click made by a key press counts no mouse clicks.
                    remove(player, event.detail === 0);
                  }}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
                    <path d="M3 3l12 12M15 3L3 15" />
                  </svg>
                </button>
              </li>
            ))}
          </ol>
        )}

        <form onSubmit={add}>
          <label htmlFor="player-name" className={styles.label}>
            Player name
          </label>
          <div className={styles.field}>
            <input
              id="player-name"
              ref={nameField}
              type="text"
              className={styles.input}
              value={name}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
            <button
              type="submit"
              className={styles.add}
              onClick={(event) => {
                if (isSecondTap(event)) event.preventDefault();
              }}
            >
              Add
            </button>
          </div>
          <p role="status" className={styles.message}>
            {refusal && MESSAGES[refusal]}
          </p>
        </form>
      </div>

      <div className={styles.controls}>
        <div className={styles.length}>
          <span className={styles.lengthLabel}>Round length</span>
          {/* aria-disabled keeps the focus on a button that has reached its limit. */}
          <button
            type="button"
            className={styles.step}
            aria-label="One minute less"
            aria-disabled={roundMinutes <= MIN_ROUND_MINUTES}
            onClick={() => {
              changeMinutes(-1);
            }}
          >
            −
          </button>
          <output className={styles.minutes}>{roundMinutes} min</output>
          <button
            type="button"
            className={styles.step}
            aria-label="One minute more"
            aria-disabled={roundMinutes >= MAX_ROUND_MINUTES}
            onClick={() => {
              changeMinutes(1);
            }}
          >
            +
          </button>
        </div>
        {tooFew && <p className={styles.hint}>Add at least {MIN_PLAYERS} players.</p>}
        <Button
          look="main"
          disabled={tooFew}
          aria-disabled={tooFew || !canStart}
          onClick={() => {
            if (canStart) onStart();
          }}
        >
          Start the round
        </Button>
      </div>
    </main>
  );
}
