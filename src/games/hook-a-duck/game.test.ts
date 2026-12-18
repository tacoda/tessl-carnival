import { describe, expect, it } from 'vitest';
import {
  CASTS_PER_ROUND,
  CAST_TIME,
  CATCH_RADIUS,
  DUCK_NUMBERS,
  DUCK_SPEED,
  castHook,
  createState,
  duckAt,
  duckPosition,
  step,
} from './game';

describe('hook a duck', () => {
  it('starts with every cast and no score', () => {
    const state = createState();
    expect(state.casts).toBe(CASTS_PER_ROUND);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.ducks.map((d) => d.points)).toEqual([...DUCK_NUMBERS]);
  });

  it('uses one cast each time the hook goes down', () => {
    const state = createState();
    expect(castHook(state, 400, 400)).toBe(true);
    expect(state.casts).toBe(CASTS_PER_ROUND - 1);
    expect(state.cast).not.toBeNull();
  });

  it('cannot cast again while the hook is still going down', () => {
    const state = createState();
    castHook(state, 400, 400);
    expect(castHook(state, 100, 100)).toBe(false);
    expect(state.casts).toBe(CASTS_PER_ROUND - 1);
  });

  it('cannot cast once the casts run out', () => {
    const state = createState();
    state.casts = 0;
    expect(castHook(state, 400, 400)).toBe(false);
    expect(state.cast).toBeNull();
  });

  it('floats the ducks round the loop', () => {
    const state = createState();
    const before = state.ducks[0].angle;
    step(state, 1);
    expect(state.ducks[0].angle).toBeCloseTo(before + DUCK_SPEED);
  });

  it('scores the number on the hooked duck once the hook reaches the water', () => {
    const state = createState();
    // The duck reaches angle 0 just as the hook reaches the water.
    state.ducks = [{ angle: -DUCK_SPEED * CAST_TIME, points: 50 }];
    const { x, y } = duckPosition({ angle: 0, points: 50 });
    castHook(state, x, y);
    step(state, CAST_TIME / 2);
    expect(state.score).toBe(0);
    step(state, CAST_TIME / 2);
    expect(state.score).toBe(50);
    expect(state.cast).toBeNull();
  });

  it('scores nothing when the hook misses', () => {
    const state = createState();
    state.ducks = [{ angle: 0, points: 50 }];
    castHook(state, 0, 0);
    step(state, CAST_TIME);
    expect(state.score).toBe(0);
    expect(state.catches[0].points).toBe(0);
  });

  it('catches a duck within the catch radius and not beyond it', () => {
    const state = createState();
    state.ducks = [{ angle: 0, points: 10 }];
    const { x, y } = duckPosition(state.ducks[0]);
    expect(duckAt(state, x + CATCH_RADIUS - 1, y)).toBe(state.ducks[0]);
    expect(duckAt(state, x + CATCH_RADIUS + 1, y)).toBeUndefined();
  });

  it('hooks the closest duck when two are in reach', () => {
    const state = createState();
    state.ducks = [
      { angle: 0, points: 10 },
      { angle: 0.05, points: 100 },
    ];
    const { x, y } = duckPosition(state.ducks[1]);
    expect(duckAt(state, x, y)?.points).toBe(100);
  });

  it('ends the round after the last cast lands', () => {
    const state = createState();
    state.casts = 1;
    castHook(state, 0, 0);
    step(state, CAST_TIME / 2);
    expect(state.phase).toBe('playing');
    step(state, CAST_TIME / 2);
    expect(state.phase).toBe('over');
  });
});
