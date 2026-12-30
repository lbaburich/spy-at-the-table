export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MAX_NAME_LENGTH = 20;

export type AddPlayerResult =
  { ok: true; players: string[] } | { ok: false; reason: 'empty' | 'repeated' | 'full' };

export function addPlayer(players: string[], name: string): AddPlayerResult {
  const trimmed = name.trim();
  if (trimmed === '') return { ok: false, reason: 'empty' };

  const lower = trimmed.toLowerCase();
  if (players.some((player) => player.toLowerCase() === lower)) {
    return { ok: false, reason: 'repeated' };
  }
  if (players.length >= MAX_PLAYERS) return { ok: false, reason: 'full' };

  return { ok: true, players: [...players, trimmed] };
}
