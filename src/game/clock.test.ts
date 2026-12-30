import { expect, test } from 'vitest';
import { pauseClock, resumeClock, startClock, timeLeft } from './clock';

test('a started clock ends one duration later', () => {
  expect(startClock(60_000, 1000)).toEqual({ endsAt: 61_000, remainingMs: 60_000 });
});

test('the time left goes down as time passes', () => {
  const clock = startClock(60_000, 1000);

  expect(timeLeft(clock, 1000)).toBe(60_000);
  expect(timeLeft(clock, 31_000)).toBe(30_000);
});

test('the time left never goes below 0', () => {
  expect(timeLeft(startClock(60_000, 1000), 100_000)).toBe(0);
});

test('the time left is never more than what the clock had when it started to run', () => {
  // A screen may still hold a time from just before the clock was started again.
  expect(timeLeft(startClock(60_000, 1000), 800)).toBe(60_000);
});

test('a paused clock keeps its time', () => {
  const paused = pauseClock(startClock(60_000, 1000), 21_000);

  expect(paused).toEqual({ endsAt: null, remainingMs: 40_000 });
  expect(timeLeft(paused, 500_000)).toBe(40_000);
});

test('a resumed clock goes on from the time it was paused at', () => {
  const paused = pauseClock(startClock(60_000, 1000), 21_000);
  const resumed = resumeClock(paused, 100_000);

  expect(resumed).toEqual({ endsAt: 140_000, remainingMs: 40_000 });
  expect(timeLeft(resumed, 110_000)).toBe(30_000);
});

test('pausing a paused clock or resuming a running one changes nothing', () => {
  const running = startClock(60_000, 1000);
  const paused = pauseClock(running, 21_000);

  expect(pauseClock(paused, 50_000)).toBe(paused);
  expect(resumeClock(running, 50_000)).toBe(running);
});

test('the clock that is passed in is not changed', () => {
  const running = startClock(60_000, 1000);
  pauseClock(running, 21_000);

  expect(running).toEqual({ endsAt: 61_000, remainingMs: 60_000 });
});
