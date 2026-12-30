import { describe, expect, test } from 'vitest';
import { deal } from './deal';
import { LOCATIONS } from './locations';

const DEALS = 24_000;

// A seeded generator (mulberry32), so that the counts are the same on every run.
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function inTurn(...values: number[]): () => number {
  return () => {
    const value = values.shift();
    if (value === undefined) throw new Error('random was called too often');
    return value;
  };
}

function countEach<Value>(values: Value[]): Map<Value, number> {
  const counts = new Map<Value, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

test('the locations are the 24 of the game, in alphabetical order', () => {
  expect(LOCATIONS).toEqual([
    'Airplane',
    'Bank',
    'Beach',
    'Casino',
    'Cathedral',
    'Circus',
    'Embassy',
    'Hospital',
    'Hotel',
    'Library',
    'Military base',
    'Movie studio',
    'Museum',
    'Night club',
    'Pirate ship',
    'Polar station',
    'Police station',
    'Restaurant',
    'School',
    'Space station',
    'Submarine',
    'Supermarket',
    'Theater',
    'Zoo',
  ]);
});

describe.each([3, 4, 5, 6, 7, 8])('a deal for %i players', (playerCount) => {
  test('picks a spy and a first asker who are at the table', () => {
    const random = seededRandom(playerCount);
    const positions = [...Array(playerCount).keys()];
    const deals = Array.from({ length: 1000 }, () => deal(playerCount, random));

    expect(new Set(deals.map((dealt) => dealt.spyIndex))).toEqual(new Set(positions));
    expect(new Set(deals.map((dealt) => dealt.firstAskerIndex))).toEqual(new Set(positions));
  });

  test('picks the first of everything when random returns 0', () => {
    expect(deal(playerCount, () => 0)).toEqual({
      location: 'Airplane',
      spyIndex: 0,
      firstAskerIndex: 0,
    });
  });

  test('picks the last of everything when random returns 0.999999', () => {
    expect(deal(playerCount, () => 0.999999)).toEqual({
      location: 'Zoo',
      spyIndex: playerCount - 1,
      firstAskerIndex: playerCount - 1,
    });
  });
});

test('random picks the location, then the spy, then who asks first', () => {
  expect(deal(5, inTurn(0.999999, 0, 0.5))).toEqual({
    location: 'Zoo',
    spyIndex: 0,
    firstAskerIndex: 2,
  });
});

describe('24,000 deals for 5 players', () => {
  const random = seededRandom(1);
  const deals = Array.from({ length: DEALS }, () => deal(5, random));

  test('make each player the spy between 4,400 and 5,200 times', () => {
    const counts = countEach(deals.map((dealt) => dealt.spyIndex));

    expect(counts.size).toBe(5);
    for (const count of counts.values()) {
      expect(count).toBeGreaterThanOrEqual(4400);
      expect(count).toBeLessThanOrEqual(5200);
    }
  });

  test('bring up every location between 800 and 1,200 times', () => {
    const counts = countEach(deals.map((dealt) => dealt.location));

    expect(counts.size).toBe(LOCATIONS.length);
    for (const count of counts.values()) {
      expect(count).toBeGreaterThanOrEqual(800);
      expect(count).toBeLessThanOrEqual(1200);
    }
  });
});

test.each([2, 9])('a deal for %i players throws a RangeError', (playerCount) => {
  expect(() => deal(playerCount, () => 0)).toThrow(RangeError);
});
