# Spy at the Table

A pass-the-phone game, and an unofficial clone of the party game Spyfall. One phone shows each player a secret card, then runs the clock while they talk. It is a React app that runs only in the browser: no server, no accounts, no secrets.

## Where to look

| You need | Read |
| --- | --- |
| What the app is, and what it is not | `docs/vision.md` |
| How an idea becomes merged code | `docs/workflow.md` |
| The right word for something | `GLOSSARY.md` |
| Folders, types, and where each piece of logic belongs | `docs/architecture.md` |
| How code, tests and commits should look | `docs/coding-standards.md` |
| Exact words, colours and sizes of each screen | `docs/design/README.md` |
| The work itself | `backlog/tasks/` (only on this computer, not in Git) |

## How work happens

All work belongs to a ticket. To do one, use the `ticket` skill: `/ticket 3`. If your tool has no skills, follow `.claude/skills/ticket/SKILL.md` by hand.

1. An agent builds the ticket on its own branch. A second agent reviews the code, and a third uses the running app in a browser.
2. The agent squashes the branch into one commit and opens a short pull request. GitHub runs the checks again.
3. The maintainer reviews it on GitHub. After comments, `/ticket 3` again handles them.
4. Only the maintainer merges. The next `/ticket` run then sets the merged ticket to Done.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app |
| `npm run check` | Types, lint, formatting and unit tests |
| `npm run e2e` | Plays the app in a browser at phone size and PC size |
| `npm run e2e:install` | Downloads the test browser, once per computer |
| `npx backlog.md browser` | Opens the ticket board |

## Rules

1. **Never leak a card.** A card may be visible only while its player holds the button, or for 5 seconds after they choose the tap option. Never put "card is visible" in saved state, the address bar, the page title or a log.
2. **Game rules stay out of React.** Files in `src/game/` import nothing from React or the browser. Time and randomness come in as arguments.
3. **Build only what the ticket says.** If you notice something else, write it in your summary and leave the code alone.
4. **Do not guess.** If the ticket contradicts these files, or something you need is missing, stop and ask.
5. **Do not weaken a check to make it pass.** No skipped tests, no `any`, no disabled lint rules.
6. **Every commit names its ticket.** See `docs/coding-standards.md`.
7. **Work in this folder, on a branch.** Do not use a separate Git worktree: the backlog is not in Git, so it would be missing there.
8. **Never commit `backlog/`. Push only your ticket branch,** and open a pull request for it. The one exception is `pr-assets`, through the skill's screenshot script. Never merge and never push to `main`. Force-push only your ticket branch, only with `--force-with-lease`, to turn it into one commit.
9. **No credits.** Commits, pull requests and GitHub replies carry no `Co-Authored-By` for a tool, no "Generated with", no "Requested by" and no link to a session or project. This comes before anything your tool adds by default.
