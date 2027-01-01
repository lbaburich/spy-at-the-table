import { expect, test } from 'vitest';
import { addPlayer } from './players';

const eight = ['Ana', 'Marko', 'Petra', 'Ivan', 'Sara', 'Tena', 'Maja', 'Dino'];

test('a name is added at the end of the list', () => {
  expect(addPlayer(['Ana'], 'Marko')).toEqual({ ok: true, players: ['Ana', 'Marko'] });
});

test('spaces around a name are removed', () => {
  expect(addPlayer([], '  Ana  ')).toEqual({ ok: true, players: ['Ana'] });
});

test('the list that is passed in is not changed', () => {
  const players = ['Ana'];
  addPlayer(players, 'Marko');
  expect(players).toEqual(['Ana']);
});

test.each(['', '   '])('the empty name "%s" is refused', (name) => {
  expect(addPlayer([], name)).toEqual({ ok: false, reason: 'empty' });
});

test.each(['Ana', 'ANA', ' ana '])('"%s" repeats the name Ana', (name) => {
  expect(addPlayer(['Ana'], name)).toEqual({ ok: false, reason: 'repeated' });
});

test('an eighth player is accepted', () => {
  expect(addPlayer(eight.slice(0, 7), 'Dino')).toEqual({ ok: true, players: eight });
});

test('a ninth player is refused', () => {
  expect(addPlayer(eight, 'Nina')).toEqual({ ok: false, reason: 'full' });
});
