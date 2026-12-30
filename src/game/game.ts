import type { Action, Game } from './types';

export const MIN_ROUND_MINUTES = 1;
export const MAX_ROUND_MINUTES = 30;
const DEFAULT_ROUND_MINUTES = 8;

export const initialGame: Game = {
  screen: 'setup',
  settings: { players: [], roundMinutes: DEFAULT_ROUND_MINUTES },
};

export function play(game: Game, action: Action): Game {
  return { ...game, settings: action.settings };
}
