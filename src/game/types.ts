export interface Settings {
  players: string[]; // 3 to 8, in the order the phone goes round
  roundMinutes: number; // 1 to 30, starts at 8
}

export interface Deal {
  location: string;
  spyIndex: number; // position in settings.players
  firstAskerIndex: number;
}

export type Game =
  | { screen: 'setup'; settings: Settings }
  | { screen: 'handover'; settings: Settings; deal: Deal; playerIndex: number; endsAt: number }
  | { screen: 'card'; settings: Settings; deal: Deal; playerIndex: number; hasLooked: boolean };

export type Action =
  | { type: 'changeSettings'; settings: Settings }
  | { type: 'start'; deal: Deal; now: number }
  | { type: 'handoverDone' }
  | { type: 'looked' }
  | { type: 'passOn'; now: number };
