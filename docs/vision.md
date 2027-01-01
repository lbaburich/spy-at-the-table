# Vision

Spy at the Table is a clone of the party game Spyfall. One phone replaces the cards and the stopwatch. The talking stays at the table.

The screens are in `docs/design/`.

## How a round goes

1. Enter 3 to 8 names and choose the round length.
2. The app names who gets the phone and counts down 15 seconds. That player can skip the wait.
3. The player holds a button to see their card. Letting go hides it.
4. They pass the phone on, until everyone has looked.
5. The clock runs. The app names who asks first, and anyone can open the list of locations.
6. The group accuses out loud, or the spy stops the clock and names the location.
7. The app shows the spy and the location. The same group can play again.

## In the first version

- Setup, handover, card, clock, list of locations and answer
- Pause, for an accusation during the round
- A saved round, so a refresh or a locked phone does not ruin the game
- Phone and PC layouts

## Not in the first version

- A server, accounts, or play across several phones
- Points and voting on the phone
- A role for each player, such as "nurse" at the hospital
- More than one spy
- Languages other than English

## How it fits together

```mermaid
flowchart LR
  Players -->|tap, hold| Screens["Screens (React)"]
  Screens -->|what was done| Rules["Game rules (plain TypeScript)"]
  Rules -->|what to show| Screens
  Locations["Locations (a list in the code)"] -->|pick one| Rules
  Rules -->|save| Saved["Saved round (this browser only)"]
  Saved -->|after a refresh| Rules
  Clock["Device clock"] --> Screens
```

The rules know nothing about React, so tests can play whole rounds without a screen.

## What could go wrong

| Risk | How it is handled |
| --- | --- |
| Someone sees another player's card | The card shows only while held. Back and refresh never bring it up |
| People recognise the spy's screen from a distance | Both cards share one colour and layout |
| The phone locks and the clock drifts | Store the end time and compare it with the device clock |
| The screen goes dark mid-round | Keep it awake where the browser allows it |
| Holding is hard for someone | The space bar works on a PC. A tap option shows the card for 5 seconds |

The saved round holds the answer, so someone who opens the browser's developer tools can cheat. That is acceptable among friends.

## How it is verified

- Play a full round at phone size (390 x 844) and PC size (1280 x 800), with screenshots.
- Press back and refresh on every screen that follows a card. No card may appear.
- Play many simulated rounds. Each has exactly one spy, and every other player gets the same location.
- Lock a real phone for a minute. The clock must still be right.

## Rules taken from the board game

From the [rulebook](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/Spyfall%20Instructions.pdf), a [web copy of the rules](https://ultraboardgames.com/spyfall/game-rules.php) and the [publisher's page](https://hobbyworldint.com/portfolio-item/spyfall/):

- 3 to 8 players, and 8 minutes a round. New players may want 12 to 15.
- Whoever answers asks the next question, but not to the player who just asked them.
- Each player may stop the clock once per round to accuse. Everyone except the accused must agree.
- When time runs out, players accuse in turn. If nobody is convicted, the spy wins.
- The spy may stop the clock and name the location. A right guess wins, a wrong one loses.

## Decisions

**The game**

- **A card shows only while the player holds a button.** It does not open by itself after the 15 seconds, because the phone may still be in the wrong hands.
- **People who can't hold a button can tap instead,** and the card shows for 5 seconds.
- **The app picks who asks first at random.** In the board game it is the dealer.
- **When a round ends, the phone only shows the answer.** The group votes out loud and keeps any score itself.
- **There are 24 locations, a starting list written for this app.** The board game has 30.
- **Names are remembered for the next round,** on this device only.
- **The app is called "Spy at the Table",** because "Spyfall" is the name of a published game. It is an unofficial clone and says so in the README.

**The project**

- **Tickets live in the `backlog` folder on the maintainer's computer,** not in Git. They are managed with [Backlog.md](https://github.com/MrLesk/Backlog.md), and commits name them, as in `Refs: TASK-1`.
- **Every ticket becomes a pull request on GitHub,** and only the maintainer merges it.
