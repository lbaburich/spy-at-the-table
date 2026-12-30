import { expect, test } from 'vitest';
import { initialGame, play } from './game';

test('a new game is on the setup screen with no players and 8 minutes', () => {
  expect(initialGame).toEqual({ screen: 'setup', settings: { players: [], roundMinutes: 8 } });
});

test('changeSettings replaces the settings and leaves the old game alone', () => {
  const settings = { players: ['Ana'], roundMinutes: 9 };

  expect(play(initialGame, { type: 'changeSettings', settings })).toEqual({
    screen: 'setup',
    settings,
  });
  expect(initialGame.settings).toEqual({ players: [], roundMinutes: 8 });
});
