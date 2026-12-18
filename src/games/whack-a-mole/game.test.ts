import { describe, expect, it } from 'vitest';
import {
  END_INTERVAL,
  POINTS_PER_WHACK,
  ROUND_TIME,
  START_INTERVAL,
  UP_TIME,
  createState,
  popInterval,
  step,
  whack,
} from './game';

const first = () => 0;

describe('whack-a-mole', () => {
  it('starts with a grid of empty holes, a full clock and no score', () => {
    const state = createState();
    expect(state.holes).toHaveLength(9);
    expect(state.holes.every((h) => h.upFor === 0)).toBe(true);
    expect(state.timeLeft).toBe(ROUND_TIME);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('pops a mole up once the first interval passes', () => {
    const state = createState();
    step(state, START_INTERVAL - 0.01, first);
    expect(state.holes.some((h) => h.upFor > 0)).toBe(false);
    step(state, 0.02, first);
    expect(state.holes[0].upFor).toBe(UP_TIME);
  });

  it('drops a mole back down after it has been up for UP_TIME', () => {
    const state = createState();
    state.holes[4].upFor = UP_TIME;
    step(state, UP_TIME / 2, first);
    expect(state.holes[4].upFor).toBeGreaterThan(0);
    step(state, UP_TIME / 2, first);
    expect(state.holes[4].upFor).toBe(0);
  });

  it('scores a whack on a mole that is up and sends it back down', () => {
    const state = createState();
    const hole = state.holes[2];
    hole.upFor = UP_TIME;
    expect(whack(state, hole.x, hole.y)).toBe(true);
    expect(state.score).toBe(POINTS_PER_WHACK);
    expect(hole.upFor).toBe(0);
  });

  it('scores nothing for a whack on an empty hole or the grass', () => {
    const state = createState();
    const hole = state.holes[2];
    expect(whack(state, hole.x, hole.y)).toBe(false);
    hole.upFor = UP_TIME;
    expect(whack(state, 10, 450)).toBe(false);
    expect(state.score).toBe(0);
  });

  it('scores each mole only once', () => {
    const state = createState();
    const hole = state.holes[0];
    hole.upFor = UP_TIME;
    whack(state, hole.x, hole.y);
    whack(state, hole.x, hole.y);
    expect(state.score).toBe(POINTS_PER_WHACK);
  });

  it('pops moles up faster as the round goes on', () => {
    expect(popInterval(ROUND_TIME)).toBe(START_INTERVAL);
    expect(popInterval(ROUND_TIME / 2)).toBeLessThan(START_INTERVAL);
    expect(popInterval(ROUND_TIME / 2)).toBeGreaterThan(END_INTERVAL);
    expect(popInterval(0)).toBe(END_INTERVAL);
  });

  it('pops more moles in the last ten seconds than in the first ten', () => {
    const state = createState();
    let early = 0;
    let late = 0;
    for (let t = 0; t < ROUND_TIME - 0.05; t += 0.05) {
      const before = state.holes.filter((h) => h.upFor === UP_TIME).length;
      step(state, 0.05, first);
      const popped = state.holes.filter((h) => h.upFor === UP_TIME).length > before ? 1 : 0;
      if (t < 10) early += popped;
      if (t >= ROUND_TIME - 10) late += popped;
      // Whack every mole straight away so a hole is always free.
      for (const hole of state.holes) hole.upFor = 0;
    }
    expect(late).toBeGreaterThan(early);
  });

  it('ends the round when the clock runs out, and clears the moles', () => {
    const state = createState();
    state.timeLeft = 0.1;
    state.holes[0].upFor = UP_TIME;
    step(state, 0.2, first);
    expect(state.timeLeft).toBe(0);
    expect(state.phase).toBe('over');
    expect(state.holes.every((h) => h.upFor === 0)).toBe(true);
  });

  it('cannot whack once the round is over', () => {
    const state = createState();
    state.phase = 'over';
    const hole = state.holes[0];
    hole.upFor = UP_TIME;
    expect(whack(state, hole.x, hole.y)).toBe(false);
    expect(state.score).toBe(0);
  });
});
