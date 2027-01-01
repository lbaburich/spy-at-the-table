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

const toLastCard: Action[] = [start, handoverDone, passOn, handoverDone, passOn, handoverDone];
const pause: Action = { type: 'pause', now: 110_000 };
const resume: Action = { type: 'resume', now: 200_000 };
const endRound: Action = { type: 'endRound' };

test('passOn from the last player starts the round with the clock running', () => {
  expect(playAll(...toLastCard, passOn)).toEqual({
    screen: 'round',
    settings,
    deal,
    clock: { endsAt: 530_000, remainingMs: 480_000 },
  });
});

test('pause stops the clock of the round and resume starts it from the same time', () => {
  expect(playAll(...toLastCard, passOn, pause)).toMatchObject({
    screen: 'round',
    clock: { endsAt: null, remainingMs: 420_000 },
  });
  expect(playAll(...toLastCard, passOn, pause, resume)).toMatchObject({
    screen: 'round',
    clock: { endsAt: 620_000, remainingMs: 420_000 },
  });
});

test('endRound opens the accusation once', () => {
  const accuse = playAll(...toLastCard, passOn, endRound);

  expect(accuse).toEqual({ screen: 'accuse', settings, deal });
  expect(play(accuse, endRound)).toBe(accuse);
  expect(play(accuse, pause)).toBe(accuse);
  expect(play(accuse, resume)).toBe(accuse);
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
  expect(play(card, endRound)).toBe(card);
  expect(play(card, pause)).toBe(card);

  const round = playAll(...toLastCard, passOn);
  expect(play(round, passOn)).toBe(round);
  expect(play(round, resume)).toBe(round);
  const paused = play(round, pause);
  expect(play(paused, pause)).toBe(paused);
});

const showAnswer: Action = { type: 'showAnswer' };
const playAgain: Action = {
  type: 'playAgain',
  deal: { location: 'Bank', spyIndex: 2, firstAskerIndex: 0 },
  now: 90_000,
};
const changePlayers: Action = { type: 'changePlayers' };
const toAnswer = [...toLastCard, passOn, endRound, showAnswer];

test('showAnswer opens the answer for the same deal', () => {
  expect(playAll(...toAnswer)).toEqual({ screen: 'answer', settings, deal });
});

test('playAgain hands the phone to the first player with the new deal', () => {
  expect(play(playAll(...toAnswer), playAgain)).toEqual({
    screen: 'handover',
    settings,
    deal: { location: 'Bank', spyIndex: 2, firstAskerIndex: 0 },
    playerIndex: 0,
    endsAt: 105_000,
  });
});

test('changePlayers opens setup with the same settings', () => {
  expect(play(playAll(...toAnswer), changePlayers)).toEqual({ screen: 'setup', settings });
});

test('the answer actions belong only to their own screens', () => {
  const round = playAll(...toLastCard, passOn);
  const accuse = play(round, endRound);
  const answer = play(accuse, showAnswer);

  expect(play(round, showAnswer)).toBe(round);
  expect(play(accuse, playAgain)).toBe(accuse);
  expect(play(accuse, changePlayers)).toBe(accuse);
  expect(play(answer, showAnswer)).toBe(answer);
  expect(play(answer, endRound)).toBe(answer);
});
