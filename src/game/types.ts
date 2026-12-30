export interface Settings {
  players: string[]; // 3 to 8, in the order the phone goes round
  roundMinutes: number; // 1 to 30, starts at 8
}

export interface Game {
  screen: 'setup';
  settings: Settings;
}

export interface Action {
  type: 'changeSettings';
  settings: Settings;
}

export interface Deal {
  location: string;
  spyIndex: number; // position in settings.players
  firstAskerIndex: number;
}
