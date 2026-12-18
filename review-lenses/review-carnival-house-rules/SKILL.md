---
name: review-carnival-house-rules
description: Review a change to a carnival game for whether it keeps the house rules in AGENTS.md on registering on the midway, reporting scores through the shared scores module, and drawing with the carnival's theme, and whether its README lists its controls. Use as one lens in a code review run on changes under src/games/.
---

# Review lens: Carnival House Rules

Review changes to the games under `src/games/` against house rules 1 to 3 in the root `AGENTS.md`: every game registers on the midway, reports scores through `recordScore` from `src/carnival`, and draws with `theme` and `canvasFont`. It also checks one part of house rule 6: every game's README lists its controls.

## Scope

- **Registration** Whether a game reaches the midway the way every other game does: its own folder `src/games/<game-id>/`, a `game.ts` whose default export is its `CarnivalGame`, and an `id` that matches the folder. `src/games/index.ts` finds games from that shape alone, so a game that is wired in by hand, through `src/games/index.ts`, `src/main.ts` or `src/midway/`, or that lives outside its own folder, works around the loader that keeps the midway in step with the folders.
- **Scores** Whether a game reports through the shared scores module: `recordScore(game.id, score)` imported from `src/carnival`, called once when a round ends. A game that reads or writes local storage itself, or keeps its own high score table, holds scores the booth card's best score never shows, and one that writes the shared storage key can corrupt every game's scores. A game that records on every frame or every hit fills its table, which keeps 50 entries per game, with partial scores of one round. A game that never calls it shows "No scores yet" on its booth forever.
- **Theme** Whether a game draws with `theme` and `canvasFont` from `src/carnival/theme.ts`, not its own hex colours, colour names, `rgb()` values or font strings. Nothing breaks for the player when a game skips the theme: its booth looks out of place, and a later change to the theme does not reach it.
- **Controls** Whether every game's `README.md` lists its controls: each input the game listens for in `start`, such as moving the mouse, a click or a key, and what it does. A player who opens the README to learn how to play finds no way to aim or throw, or a key the game no longer reads.

## Method

Start from each changed file under `src/games/` and read the house rules in the root `AGENTS.md`, then any `AGENTS.md` or `CLAUDE.md` in the game's folder.

For a new or moved game, compare the folder name, the file that holds the default export, and the `id` it exports. Use `src/games/water-cannon/` as the precedent.

For scores, follow each place the change computes or stores a final score to where it is reported, and check how many times a round can reach `recordScore`.

For controls, list the events `start` listens for in `game.ts`, such as `pointermove`, `pointerdown` and `keydown` with the keys it checks, and compare them with the README's how to play section. Do this for a new game, a change to the listeners in `start`, and a change to the README.

For drawing, read each value assigned to `fillStyle`, `strokeStyle`, `shadowColor` and `font`, and each colour or font passed to a canvas or DOM call, back to where it comes from.

## Threshold

Report a change that breaks one of house rules 1 to 3 in code under `src/games/`, or that leaves a game's README without one of its controls.

Do not report:

- Code outside `src/games/`. `src/carnival/` defines the theme and the scores module, and `src/midway/palette.ts` has its own scenery colours.
- Values derived from the theme, such as a `theme.colors` value with an alpha suffix, a size computed from `theme.font` or `theme.canvas`, or a gradient built from theme colours.
- Test data in `game.test.ts`, such as a colour or score a test asserts against.
- Anything lint, the type-checker or the tests already enforce. A `game.ts` without a default export, or with an `id` that differs from its folder, makes `src/games/index.ts` throw when the midway loads, so `src/games/index.test.ts` fails and `npm run check` catches it. The same test catches a game folder the loader cannot find. Report these only when the change also edits that test or the loader to let them through.
- House rules 4 to 7, such as testability, cleanup in `start`, the rest of the README and one game per change, apart from the README's controls. They belong to the other lenses.
- A README that names a control in other words than the code, such as "tap" for a click, when a player would still find it.

## Reporting

- Name the rule, the file and line, and what the player or the next game author sees because of it: a booth that is missing or wired in by hand, a best score the midway never shows, a booth that does not match the theme, or a README that leaves a player without a control.
- Say when nothing breaks for the player, so the finding is weighed as a house rule rather than a defect.
- State the fix in the carnival's own terms: the `theme` key or `canvasFont` size to use, where in the round's end to call `recordScore`, the folder and default export the game needs, or the README line that names the missing control.
