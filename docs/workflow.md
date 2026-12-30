# Workflow

How an idea becomes code on `main`. Each step leaves something behind, and the next step starts only when that is ready.

| Step | What it leaves | Ready when |
| --- | --- | --- |
| 1. Idea | `docs/north-star.md`: what, for whom and why | It fits in two sentences and the maintainer agrees |
| 2. Scope | `docs/vision.md` and `GLOSSARY.md`: features, non-goals, risks, decisions and the words to use | No question is open and the maintainer agrees |
| 3. Design | `docs/design/`: every key screen at phone and PC size | The maintainer agrees with the screens |
| 4. Tickets | Small tickets with acceptance criteria, a risk and how to verify them | A stranger could check each ticket from its text alone |
| 5. Build | A branch for one ticket, built test first | `npm run check` and `npm run e2e` pass |
| 6. Review | Findings from someone who did not write the code | Every finding that must be fixed is fixed |
| 7. Verification | Evidence for each acceptance criterion | Someone else has used the running app. Nothing has failed, and only what needs a person, the pull request or the merge is still unproven |
| 8. Pull request | One squashed commit with a short description | GitHub's checks pass and the maintainer merges it |
| 9. Look back | A new check, or a clearer document | The same problem cannot easily happen again |

Steps 1 to 3 happen once, and again when the scope changes. Step 4 repeats for each feature, steps 5 to 8 for each ticket, and step 9 follows each feature. A small fix may start at step 5, but it still needs a ticket.

## Rules at every step

- **The maintainer decides.** Whoever builds looks up facts and asks only about real choices, each with a recommendation.
- **One ticket, one fresh session.** What the next person or agent needs is in a file, not in a conversation.
- **Nobody signs off their own work.** Review and verification are done by someone else, or by a separate agent.
- **Evidence is output or a screenshot.** Reading the code is not enough. Screens are checked at phone and PC size.
- **When something goes wrong, fix the cause where it lasts longest:** a better design first, then a type or lint rule, then a test, then a written rule.
- **No real secrets.** Development uses made-up values.

## Where the details are

- Building a ticket, step by step: `.claude/skills/ticket/SKILL.md`
- Code, tests, commits and pull requests: `docs/coding-standards.md`
- Review and verification: `.claude/agents/`
