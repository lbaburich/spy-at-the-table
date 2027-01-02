import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Deal, Game, Settings } from '../game/types';
import { loadGame, saveGame } from './storage';

const KEY = 'spy-at-the-table:v1';
const settings: Settings = { players: ['Ana', 'Marko', 'Petra'], roundMinutes: 8 };
const deal: Deal = { location: 'Bank', spyIndex: 1, firstAskerIndex: 2 };

const games: Game[] = [
  { screen: 'setup', settings: { players: [], roundMinutes: 8 } },
  { screen: 'setup', settings },
  { screen: 'handover', settings, deal, playerIndex: 0, endsAt: 1_000_000 },
  { screen: 'card', settings, deal, playerIndex: 2, hasLooked: true },
  { screen: 'round', settings, deal, clock: { endsAt: 1_000_000, remainingMs: 480_000 } },
  { screen: 'round', settings, deal, clock: { endsAt: null, remainingMs: 1234 } },
  { screen: 'accuse', settings, deal },
  { screen: 'answer', settings, deal },
];

const saved = new Map<string, string>();

beforeEach(() => {
  saved.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each(games)('a saved $screen screen loads as it was', (game) => {
  saveGame(game);

  expect(loadGame()).toEqual(game);
});

test('the game is saved under spy-at-the-table:v1', () => {
  saveGame({ screen: 'setup', settings });

  expect([...saved.keys()]).toEqual([KEY]);
});

test('nothing saved loads as null', () => {
  expect(loadGame()).toBeNull();
});

const card = { screen: 'card', settings, deal, playerIndex: 1, hasLooked: false };
const handover = { screen: 'handover', settings, deal, playerIndex: 1, endsAt: 1_000_000 };
const round = { screen: 'round', settings, deal, clock: { endsAt: null, remainingMs: 1000 } };
const withSettings = (changed: object) => ({ ...card, settings: { ...settings, ...changed } });
const withDeal = (changed: object) => ({ ...card, deal: { ...deal, ...changed } });
const withClock = (changed: object) => ({ ...round, clock: { ...round.clock, ...changed } });

test.each<[string, unknown]>([
  ['not an object', 7],
  ['null', null],
  ['a list', [card]],
  ['an unknown screen', { ...card, screen: 'reveal' }],
  ['no settings', { screen: 'setup' }],
  ['players that are not a list', withSettings({ players: 'Ana' })],
  ['a name that is not text', withSettings({ players: ['Ana', 5, 'Petra'] })],
  ['an empty name', withSettings({ players: ['Ana', '', 'Petra'] })],
  ['a name with spaces around it', withSettings({ players: ['Ana', ' Marko', 'Petra'] })],
  ['a name that is too long', withSettings({ players: ['Ana', 'M'.repeat(21), 'Petra'] })],
  ['a repeated name', withSettings({ players: ['Ana', 'ana', 'Petra'] })],
  [
    'too few players for a round',
    { ...withSettings({ players: ['Ana', 'Marko'] }), deal: { ...deal, firstAskerIndex: 0 } },
  ],
  ['too many players', withSettings({ players: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] })],
  ['a round that is too short', withSettings({ roundMinutes: 0 })],
  ['a round that is too long', withSettings({ roundMinutes: 31 })],
  ['half a minute', withSettings({ roundMinutes: 1.5 })],
  ['no deal', { ...card, deal: undefined }],
  ['a location that is not in the list', withDeal({ location: 'Moon' })],
  ['a spy outside the players', withDeal({ spyIndex: 3 })],
  ['a first asker outside the players', withDeal({ firstAskerIndex: -1 })],
  ['half a position', withDeal({ spyIndex: 0.5 })],
  ['a player outside the players', { ...card, playerIndex: 3 }],
  ['a player position as text', { ...card, playerIndex: '1' }],
  ['no word on whether the card was seen', { ...card, hasLooked: undefined }],
  ['a handover without an end', { ...handover, endsAt: null }],
  ['a round without a clock', { ...round, clock: undefined }],
  ['a clock without an end or a pause', withClock({ endsAt: undefined })],
  ['less than no time left', withClock({ remainingMs: -1 })],
  ['more time left than the round has', withClock({ remainingMs: 8 * 60_000 + 1 })],
])('%s loads as null', (_, value) => {
  saved.set(KEY, JSON.stringify(value));

  expect(loadGame()).toBeNull();
});

test('text that is not JSON loads as null', () => {
  saved.set(KEY, '{"screen":');

  expect(loadGame()).toBeNull();
});

test('fields that the game does not have are left behind', () => {
  saved.set(KEY, JSON.stringify({ ...card, cardVisible: true }));

  expect(loadGame()).toEqual(card);
});

test('storage that is blocked neither saves nor loads, without an error', () => {
  vi.stubGlobal('localStorage', undefined);

  expect(() => {
    saveGame({ screen: 'setup', settings });
  }).not.toThrow();
  expect(loadGame()).toBeNull();
});

// An older screen could be the card of the player before.
test('a game that cannot be saved does not leave an older one behind', () => {
  saveGame({ screen: 'card', settings, deal, playerIndex: 0, hasLooked: true });
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError');
  });

  saveGame({ screen: 'handover', settings, deal, playerIndex: 1, endsAt: 1_000_000 });

  expect(loadGame()).toBeNull();
});
