import type { Action, Deal, Game, Settings } from './types';

export const MIN_ROUND_MINUTES = 1;
export const MAX_ROUND_MINUTES = 30;
const DEFAULT_ROUND_MINUTES = 8;
const HANDOVER_MS = 15_000;

export const initialGame: Game = {
  screen: 'setup',
  settings: { players: [], roundMinutes: DEFAULT_ROUND_MINUTES },
};

function handover(settings: Settings, deal: Deal, playerIndex: number, now: number): Game {
  return { screen: 'handover', settings, deal, playerIndex, endsAt: now + HANDOVER_MS };
}

/** The next game. An action that does not belong to the screen changes nothing. */
export function play(game: Game, action: Action): Game {
  switch (action.type) {
    case 'changeSettings':
      return game.screen === 'setup' ? { ...game, settings: action.settings } : game;

    case 'start':
      return game.screen === 'setup' ? handover(game.settings, action.deal, 0, action.now) : game;

    case 'handoverDone': {
      if (game.screen !== 'handover') return game;
      const { settings, deal, playerIndex } = game;
      return { screen: 'card', settings, deal, playerIndex, hasLooked: false };
    }

    case 'looked':
      return game.screen === 'card' && !game.hasLooked ? { ...game, hasLooked: true } : game;

    case 'passOn': {
      if (game.screen !== 'card') return game;
      const next = game.playerIndex + 1;
      // The last player keeps the card until the round screen exists.
      if (next >= game.settings.players.length) return game;
      return handover(game.settings, game.deal, next, action.now);
    }
  }
}
