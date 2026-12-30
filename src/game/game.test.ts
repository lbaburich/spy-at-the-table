import { expect, test } from 'vitest';
import { initialGame, play } from './game';
import type { Action, Game } from './types';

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

const settings = { players: ['Ana', 'Marko', 'Petra'], roundMinutes: 8 };
const deal = { location: 'Hospital', spyIndex: 1, firstAskerIndex: 2 };
const setup: Game = { screen: 'setup', settings };

const playAll = (...actions: Action[]) => actions.reduce(play, setup);
const start: Action = { type: 'start', deal, now: 1000 };
const handoverDone: Action = { type: 'handoverDone' };
const looked: Action = { type: 'looked' };
const passOn: Action = { type: 'passOn', now: 50_000 };

test('start hands the phone to the first player for 15 seconds', () => {
  expect(playAll(start)).toEqual({
    screen: 'handover',
    settings,
    deal,
    playerIndex: 0,
    endsAt: 16_000,
  });
});

test('handoverDone opens the card of the same player, not yet looked at', () => {
  expect(playAll(start, handoverDone)).toEqual({
    screen: 'card',
    settings,
    deal,
    playerIndex: 0,
    hasLooked: false,
  });
});

test('looked remembers that the player has seen their card', () => {
  const card = playAll(start, handoverDone);

  expect(play(card, looked)).toEqual({ ...card, hasLooked: true });
  expect(card).toMatchObject({ hasLooked: false });
});

test('the next player has not looked yet', () => {
  expect(playAll(start, handoverDone, looked, passOn, handoverDone)).toMatchObject({
    screen: 'card',
    playerIndex: 1,
    hasLooked: false,
  });
});

test('passOn hands the phone to the next player for 15 new seconds', () => {
  expect(playAll(start, handoverDone, passOn)).toEqual({
    screen: 'handover',
    settings,
    deal,
    playerIndex: 1,
    endsAt: 65_000,
  });
});

test('the last player keeps their card after passOn', () => {
  const last = playAll(start, handoverDone, passOn, handoverDone, passOn, handoverDone);

  expect(last).toMatchObject({ screen: 'card', playerIndex: 2 });
  expect(play(last, passOn)).toBe(last);
});

test('an action that does not belong to the screen changes nothing', () => {
  const handover = playAll(start);
  const card = playAll(start, handoverDone);

  expect(play(setup, handoverDone)).toBe(setup);
  expect(play(setup, passOn)).toBe(setup);
  expect(play(setup, looked)).toBe(setup);
  expect(play(handover, looked)).toBe(handover);
  expect(play(handover, passOn)).toBe(handover);
  expect(play(handover, start)).toBe(handover);
  expect(play(handover, { type: 'changeSettings', settings })).toBe(handover);
  expect(play(card, handoverDone)).toBe(card);
  expect(play(card, start)).toBe(card);
});
