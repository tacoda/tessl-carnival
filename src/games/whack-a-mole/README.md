# Whack-a-Mole

Whack the moles as they pop up from the nine holes, before they duck back down.

## How to play

- Moles pop up one at a time from a 3 by 3 grid of holes, and stay up for 0.9 seconds.
- Click a mole while it's up to whack it. It drops straight back down.
- At the start a mole pops up every second. The gap shrinks steadily to 0.35 seconds by
  the end, so moles come faster as the round goes on.
- A round lasts 30 seconds. Click again on the game over screen to play another round.

## Scoring

Each mole you whack scores 10 points. Clicking an empty hole or the grass scores
nothing and costs nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `whack`, `step`, `popInterval`) and the
  `whackAMole` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
