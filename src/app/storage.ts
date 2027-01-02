import { MAX_ROUND_MINUTES, MIN_ROUND_MINUTES, MINUTE_MS } from '../game/game';
import { LOCATIONS } from '../game/locations';
import { MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from '../game/players';
import type { Clock, Deal, Game, Settings } from '../game/types';

const KEY = 'spy-at-the-table:v1';

export function saveGame(game: Game): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch {
    // The game goes on without saving. An older save must not stay: after a refresh it could open
    // the card of the player before. Removing also works when storage is full.
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Storage is blocked, so there is nothing to remove.
    }
  }
}

/** The saved game, or null if there is none or it is not one that this version could have saved. */
export function loadGame(): Game | null {
  try {
    const text = localStorage.getItem(KEY);
    return text === null ? null : readGame(JSON.parse(text));
  } catch {
    // Storage is blocked, or the text is not JSON.
    return null;
  }
}

// Each reader builds a new object, so that nothing else that was saved gets into the game.
function readGame(value: unknown): Game | null {
  if (!isRecord(value)) return null;

  const settings = readSettings(value.settings);
  if (!settings) return null;
  if (value.screen === 'setup') return { screen: 'setup', settings };

  const playerCount = settings.players.length;
  const deal = readDeal(value.deal, playerCount);
  if (playerCount < MIN_PLAYERS || !deal) return null;

  const { screen, playerIndex, endsAt, hasLooked } = value;
  switch (screen) {
    case 'handover':
      if (!isPosition(playerIndex, playerCount) || !isNumber(endsAt)) return null;
      return { screen, settings, deal, playerIndex, endsAt };
    case 'card':
      if (!isPosition(playerIndex, playerCount) || typeof hasLooked !== 'boolean') return null;
      return { screen, settings, deal, playerIndex, hasLooked };
    case 'round': {
      const clock = readClock(value.clock, settings.roundMinutes * MINUTE_MS);
      return clock && { screen, settings, deal, clock };
    }
    case 'accuse':
    case 'answer':
      return { screen, settings, deal };
    default:
      return null;
  }
}

function readSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null;

  const { players, roundMinutes } = value;
  if (!Array.isArray(players) || players.length > MAX_PLAYERS || !players.every(isName)) {
    return null;
  }
  if (new Set(players.map((name) => name.toLowerCase())).size !== players.length) return null;
  if (!isWhole(roundMinutes, MIN_ROUND_MINUTES, MAX_ROUND_MINUTES)) return null;

  return { players, roundMinutes };
}

function readDeal(value: unknown, playerCount: number): Deal | null {
  if (!isRecord(value)) return null;

  const { location, spyIndex, firstAskerIndex } = value;
  if (typeof location !== 'string' || !LOCATIONS.includes(location)) return null;
  if (!isPosition(spyIndex, playerCount) || !isPosition(firstAskerIndex, playerCount)) return null;

  return { location, spyIndex, firstAskerIndex };
}

function readClock(value: unknown, roundMs: number): Clock | null {
  if (!isRecord(value)) return null;

  const { endsAt, remainingMs } = value;
  if (endsAt !== null && !isNumber(endsAt)) return null;
  if (!isNumber(remainingMs) || remainingMs < 0 || remainingMs > roundMs) return null;

  return { endsAt, remainingMs };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value !== '' &&
    value === value.trim() &&
    value.length <= MAX_NAME_LENGTH
  );
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isWhole(value: unknown, min: number, max: number): value is number {
  return isNumber(value) && Number.isInteger(value) && value >= min && value <= max;
}

function isPosition(value: unknown, count: number): value is number {
  return isWhole(value, 0, count - 1);
}
