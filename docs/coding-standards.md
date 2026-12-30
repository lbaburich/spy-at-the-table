# Coding standards

## Code

- TypeScript in strict mode. No `any`, no `!` to silence a possible null, and no `as` unless a comment says why it is safe.
- Names come from `GLOSSARY.md`. Say `location`, not `place`, and `card`, not `role`.
- Function components with named exports. One component per file.
- Functions in `src/game/` are pure: the same input gives the same output, and the input is not changed.
- Give a value a name when its meaning is not obvious: `HANDOVER_MS`, not `15000`.
- Write a comment only to explain why. The code says what.
- Add a dependency only if the ticket names it, or if a tool it names can't work without it.

## Screens

- Copy words, sizes and colours from `docs/design/`. Colours and fonts come from the variables in `src/styles/global.css`.
- Phone first. The PC layout starts at `min-width: 900px`.
- Use real `<button>`, `<input>` with a `<label>`, and headings. Anything you tap is at least 44 px high.
- Everything works with a keyboard, and focus is visible.

## Tests

- Write the failing test first, see it fail for the right reason, then write the code.
- Test what a player or a caller can observe, not how the code does it.
- Game rules get unit tests (Vitest). Screens and flows get browser tests (Playwright), which run at 390 x 844 and at 1280 x 800.
- In browser tests, find things by role and name: `getByRole('button', { name: 'Start the round' })`. Control time with `page.clock` instead of waiting.
- To hold a button in a browser test, use `page.mouse.down()` on the PC. On the phone, send touch events through a CDP session, because `touchscreen` can only tap.
- To know who the spy is in a browser test, replace `Math.random` with `page.addInitScript`. Never add a test switch to the app.
- Name a test as a fact: `the spy card does not show the location`.

## Commits

The ticket files are not in Git, so a commit must make sense to someone who can't open the ticket.

[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), with the ticket in the last paragraph:

```text
feat(round): deal one location and one spy

Refs: TASK-3
```

- **Types:** `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- **Scopes:** `session`, `round`, `handover`, `card`, `tooling`, `docs`.
- The subject says what changes, starts with a verb, has no capital or full stop, and stays under 72 characters.
- While you work, commit each step that works by itself. Before review, the branch is squashed into one commit.
- No credits: no `Co-Authored-By` for a tool, no "Generated with" and no link to a session.
- Branches are named `task-3-deal-a-round`.

## Pull requests

One ticket, one branch, one commit, one pull request. The title is the ticket and what it does: `TASK-3: Deal the cards`. Merge with "Squash and merge", so `main` gets one commit for each ticket.

The description follows `.github/pull_request_template.md` and takes under a minute to read:

- **TLDR:** one or two sentences on what the change does.
- **Ticket:** one line with its ID and title.
- **What changed:** up to about six bullets, grouped by area.
- **Why:** only decisions a reviewer would question, with the reason.
- **Screenshots:** phone and PC side by side. Leave the section out if nothing visible changed.
- **Testing:** two to four lines, such as "Playwright opens the start page at 390 x 844 and 1280 x 800 and checks the heading." For game features, name the inputs and results that matter. Mention a gap only if it affects the review.

Write it for an engineer who knows React but not this project: plain and factual. Leave out how to start the project, how tickets and agents work, who merges, the ticket's acceptance criteria, rounds of checking, commit hashes, "Requested by" lines and credits for tools. Detailed test results stay in `evidence/`.
