# Architecture

Everything runs in the browser. Screens draw the game and report what the player did. The game rules decide what happens next.

## Folders

```text
src/
  main.tsx            starts React
  app/
    App.tsx           holds the Game, picks the screen
    storage.ts        saves and loads the Game (TASK-9)
    useNow.ts         gives the current time a few times a second
  game/               no React, no browser, no Date.now, no Math.random
    types.ts          the types below
    locations.ts      the list of locations
    deal.ts           picks the location, the spy and who asks first
    clock.ts          works out the time left
    game.ts           play(game, action): the next Game
  screens/            one file per screen, with its .module.css
  ui/                 pieces used by two or more screens, such as Button
  styles/global.css   colour and font variables, page basics
e2e/                  Playwright tests, one file per ticket
```

Unit tests sit next to the file they test: `deal.ts` and `deal.test.ts`.

## Types

Use these names and shapes. Add a screen to `Game` only in the ticket that builds it.

```ts
export interface Settings {
  players: string[]; // 3 to 8, in the order the phone goes round
  roundMinutes: number; // 1 to 30, starts at 8
}

export interface Deal {
  location: string;
  spyIndex: number; // position in settings.players
  firstAskerIndex: number;
}

// Running: endsAt is set. Paused: endsAt is null and remainingMs holds the rest.
export interface Clock {
  endsAt: number | null; // milliseconds, as from Date.now()
  remainingMs: number;
}

export type Game =
  | { screen: 'setup'; settings: Settings }
  | { screen: 'handover'; settings: Settings; deal: Deal; playerIndex: number; endsAt: number }
  | { screen: 'card'; settings: Settings; deal: Deal; playerIndex: number; hasLooked: boolean }
  | { screen: 'round'; settings: Settings; deal: Deal; clock: Clock }
  | { screen: 'accuse'; settings: Settings; deal: Deal }
  | { screen: 'answer'; settings: Settings; deal: Deal };

export type Action =
  | { type: 'changeSettings'; settings: Settings }
  | { type: 'start'; deal: Deal; now: number }
  | { type: 'handoverDone' }
  | { type: 'looked' }
  | { type: 'passOn'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'endRound' }
  | { type: 'showAnswer' }
  | { type: 'playAgain'; deal: Deal; now: number }
  | { type: 'changePlayers' };
```

## How the screens follow each other

| From | Action | To |
| --- | --- | --- |
| setup | `start` | handover, player 0, `endsAt` = now + 15 seconds |
| handover | `handoverDone` (time is up, or the player taps) | card, same player, `hasLooked` false |
| card | `looked` | card, `hasLooked` true |
| card | `passOn`, more players to go | handover, next player, new 15 seconds |
| card | `passOn`, last player | round, with the clock running |
| round | `pause`, `resume` | round |
| round | `endRound` (time is up, or a tap) | accuse |
| accuse | `showAnswer` | answer |
| answer | `playAgain` | handover, player 0, new deal |
| answer | `changePlayers` | setup, with the same settings |

`play` returns the same game unchanged when an action does not belong to the current screen. A late timer can then never skip a screen.

## Decisions that are easy to get wrong

- **Whether the card is visible is React state inside the card screen.** It is never part of `Game`, so it can't be saved or restored.
- **The app never adds to the browser history.** All screens share one address, so Back cannot return to a card.
- **The clock stores when it ends,** not how many ticks are left. A locked phone stops ticks but not time.
- **Only `App.tsx` calls `Date.now()` and `Math.random()`** and passes the results on. `useNow` is the one exception for time. A screen may use `setTimeout` for something that is not part of `Game`, such as the 5 second card.
- **No state library, router or component library.** `useReducer` and CSS modules are enough here.
