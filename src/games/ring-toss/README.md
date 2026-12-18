# Ring Toss

Land your rings on the necks of the bottles at the back of the booth.

## How to play

- Fifteen bottles stand on the table in three rows of five.
- Move the mouse to aim, and click to throw a ring at that spot. One ring is in
  the air at a time.
- A ring catches a bottle when it lands close enough to the bottle's neck.
  Bottles further back are smaller, so their necks are harder to catch.
- A bottle that already has a ring on it can't catch another.
- You have 8 rings. The round ends when you are out of rings and the last ring
  has landed.
- Click again on the game over screen to play another round.

## Scoring

| Row    | Points | Catches a ring within |
| ------ | ------ | --------------------- |
| Back   | 30     | 10 px of the neck     |
| Middle | 20     | 13 px of the neck     |
| Front  | 10     | 16 px of the neck     |

A miss scores nothing. Your final score is saved to the carnival's score board
when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `throwRing`, `step`, `bottleAt`,
  `ringPosition`) and the `ringToss` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
