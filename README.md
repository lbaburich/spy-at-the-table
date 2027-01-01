# Spy at the Table

[![Checks](https://github.com/lbaburich/spy-at-the-table/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/lbaburich/spy-at-the-table/actions/workflows/checks.yml)

A party game for 3 to 8 people and one phone. Everyone secretly sees the same location, except one player, who is the spy. Ask each other questions and work out who the spy is.

<p align="center">
  <img src="docs/screenshots/1-players.png" width="32%" alt="Setup: five players in a list, a round length of 8 minutes and a button to start the round">
  <img src="docs/screenshots/2-pass-the-phone.png" width="32%" alt="Handover: pass the phone to Ana, with a countdown">
  <img src="docs/screenshots/3-location-card.png" width="32%" alt="A card that says: you are at the Hospital">
  <img src="docs/screenshots/4-spy-card.png" width="32%" alt="A card that says: you are the Spy">
  <img src="docs/screenshots/5-clock.png" width="32%" alt="The round: the time left and who asks first">
  <img src="docs/screenshots/6-answer.png" width="32%" alt="The answer: who the spy was and where everyone else was">
</p>

## How a round works

1. **Enter the players** and choose how long the round lasts.
2. **Pass the phone round.** The app says whose turn it is.
3. **Hold the button to see your card.** It shows the location, or says that you are the spy. Let go and it hides.
4. **Talk.** The app picks who asks first and runs the clock. Good questions show that you know the location without giving it away.
5. **Accuse someone.** The group decides out loud who the spy is. The spy can also stop the clock and name the location.
6. **See the answer,** and play again with the same group.

The phone deals the cards and keeps the time. The talking, the voting and the score stay at the table.

## About this project

This is an unofficial clone of the party game [Spyfall](https://hobbyworldint.com/portfolio-item/spyfall/). I made it as a hobby project: something to build, and something to play with friends. It is not connected to the makers of Spyfall.

## For developers

The app is built with React, TypeScript and Vite. It runs only in the browser, with no server and no accounts. The current round is saved in the browser, so a refresh does not end it. Vitest tests the game rules, and Playwright plays the app at phone and PC size.

Use [Node.js](https://nodejs.org/) 26, the version that the checks on GitHub use.

```sh
git clone https://github.com/lbaburich/spy-at-the-table.git
cd spy-at-the-table
npm ci
npm run dev
```

Then open the address that `npm run dev` prints.

| Command | What it does |
| --- | --- |
| `npm run check` | Checks types, lint and formatting, and runs the unit tests |
| `npm run e2e:install` | Downloads the test browser, once per computer |
| `npm run e2e` | Plays the app in a browser at phone size and PC size |

| Folder | What is in it |
| --- | --- |
| `src/game/` | The game rules, in plain TypeScript without React |
| `src/screens/` | The screens, their parts and their styles |
| `src/app/` | Connects the rules and the screens, and saves the round |
| `src/ui/`, `src/styles/` | Shared pieces, colours and fonts |
| `e2e/` | Browser tests |
| `docs/` | The documents below, the screen designs and the screenshots |

- [Vision](docs/vision.md): what the app is, and what it is not
- [Architecture](docs/architecture.md): folders, types and how the screens follow each other
- [Coding standards](docs/coding-standards.md): code, tests, commits and pull requests
- [Workflow](docs/workflow.md): how an idea becomes merged code
