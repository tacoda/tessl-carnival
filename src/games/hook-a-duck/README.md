# Hook a Duck

Hook the rubber ducks as they float round the stream.

## How to play

- Twelve rubber ducks float round a looping stream.
- Move the mouse to choose where the hook goes, and click to lower it. The hook
  takes half a second to reach the water, so cast ahead of the duck you want.
  One hook is down at a time.
- The hook catches the closest duck within 26 px of where it lands.
- You have 10 casts. The round ends when you are out of casts and the last hook
  has reached the water.
- Click again on the game over screen to play another round.

## Scoring

Each duck has a number on its base, hidden until you hook it, and that number
is what it scores. Round the loop the numbers are 10, 20, 10, 50, 10, 20, 10,
30, 10, 100, 10 and 20. A duck goes back in the stream after you hook it, so
you can hook it again. A miss scores nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `castHook`, `step`, `duckAt`,
  `duckPosition`) and the `hookADuck` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
