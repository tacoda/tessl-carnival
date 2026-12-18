import { describe, expect, it } from 'vitest';
import {
  FLIGHT_TIME,
  RINGS_PER_ROUND,
  ROWS,
  THROWER,
  bottleAt,
  createState,
  ringPosition,
  step,
  throwRing,
} from './game';

describe('ring toss', () => {
  it('starts with a full set of rings, a grid of bottles and no score', () => {
    const state = createState();
    expect(state.rings).toBe(RINGS_PER_ROUND);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.bottles).toHaveLength(15);
    expect(state.bottles.every((b) => !b.ringed)).toBe(true);
  });

  it('uses one ring per throw', () => {
    const state = createState();
    expect(throwRing(state, 400, 200)).toBe(true);
    expect(state.rings).toBe(RINGS_PER_ROUND - 1);
    expect(state.flight).not.toBeNull();
  });

  it('throws one ring at a time', () => {
    const state = createState();
    throwRing(state, 400, 200);
    expect(throwRing(state, 400, 200)).toBe(false);
    expect(state.rings).toBe(RINGS_PER_ROUND - 1);
  });

  it('cannot throw once the rings run out', () => {
    const state = createState();
    state.rings = 0;
    expect(throwRing(state, 400, 200)).toBe(false);
    expect(state.flight).toBeNull();
  });

  it('scores a ring that lands on a bottle neck, once it lands', () => {
    const state = createState();
    const bottle = state.bottles[0];
    throwRing(state, bottle.x, bottle.y);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(0);
    step(state, FLIGHT_TIME);
    expect(state.score).toBe(bottle.points);
    expect(bottle.ringed).toBe(true);
    expect(state.flight).toBeNull();
  });

  it('scores nothing for a ring that misses every neck', () => {
    const state = createState();
    throwRing(state, 10, 450);
    step(state, FLIGHT_TIME);
    expect(state.score).toBe(0);
    expect(state.misses).toHaveLength(1);
  });

  it('scores bottles further back higher', () => {
    const points = ROWS.map((row) => row.points);
    expect(points).toEqual([...points].sort((a, b) => b - a));
    expect(new Set(points).size).toBe(ROWS.length);
  });

  it('catches a ring within the neck radius and misses one outside it', () => {
    const state = createState();
    const bottle = state.bottles[0];
    expect(bottleAt(state, bottle.x + bottle.neckRadius - 1, bottle.y)).toBe(bottle);
    expect(bottleAt(state, bottle.x + bottle.neckRadius + 1, bottle.y)).toBeUndefined();
  });

  it('does not let a ringed bottle catch a second ring', () => {
    const state = createState();
    const bottle = state.bottles[0];
    bottle.ringed = true;
    throwRing(state, bottle.x, bottle.y);
    step(state, FLIGHT_TIME);
    expect(state.score).toBe(0);
  });

  it('ends the round when the rings run out and the last ring has landed', () => {
    const state = createState();
    state.rings = 1;
    throwRing(state, 400, 200);
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('playing');
    step(state, FLIGHT_TIME);
    expect(state.phase).toBe('over');
    expect(throwRing(state, 400, 200)).toBe(false);
  });

  it('flies a ring from the thrower to where it was aimed', () => {
    const flight = { fromX: THROWER.x, fromY: THROWER.y, toX: 100, toY: 150, time: 0 };
    expect(ringPosition(flight)).toMatchObject({ x: THROWER.x, y: THROWER.y });
    const landed = ringPosition({ ...flight, time: FLIGHT_TIME });
    expect(landed.x).toBeCloseTo(100);
    expect(landed.y).toBeCloseTo(150);
    expect(landed.height).toBeCloseTo(0);
    expect(ringPosition({ ...flight, time: FLIGHT_TIME / 2 }).height).toBeGreaterThan(0);
  });
});
