import type { Clock } from './types';

export function startClock(durationMs: number, now: number): Clock {
  return { endsAt: now + durationMs, remainingMs: durationMs };
}

export function timeLeft({ endsAt, remainingMs }: Clock, now: number): number {
  if (endsAt === null) return remainingMs;
  // `now` may be from just before the clock was started again, which must not add time.
  return Math.max(0, Math.min(remainingMs, endsAt - now));
}

export function pauseClock(clock: Clock, now: number): Clock {
  if (clock.endsAt === null) return clock;
  return { endsAt: null, remainingMs: timeLeft(clock, now) };
}

export function resumeClock(clock: Clock, now: number): Clock {
  if (clock.endsAt !== null) return clock;
  return startClock(clock.remainingMs, now);
}
