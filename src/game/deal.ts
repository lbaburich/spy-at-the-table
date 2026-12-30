import { LOCATIONS } from './locations';
import { MAX_PLAYERS, MIN_PLAYERS } from './players';
import type { Deal } from './types';

function pickIndex(length: number, random: () => number): number {
  return Math.floor(random() * length);
}

export function deal(playerCount: number, random: () => number): Deal {
  if (playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new RangeError(`A deal needs ${String(MIN_PLAYERS)} to ${String(MAX_PLAYERS)} players`);
  }

  const location = LOCATIONS[pickIndex(LOCATIONS.length, random)];
  if (location === undefined) {
    throw new RangeError('random must return a number from 0 up to, but not including, 1');
  }
  const spyIndex = pickIndex(playerCount, random);
  const firstAskerIndex = pickIndex(playerCount, random);

  return { location, spyIndex, firstAskerIndex };
}
