import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const RINGS_PER_ROUND = 8;
/** Seconds a ring spends in the air. */
export const FLIGHT_TIME = 0.6;
export const THROWER = { x: WIDTH / 2, y: HEIGHT - 30 } as const;
const BOTTLES_PER_ROW = 5;
/** Back row first. Bottles further back are smaller and score more. */
export const ROWS = [
  { y: 140, points: 30, neckRadius: 10 },
  { y: 220, points: 20, neckRadius: 13 },
  { y: 300, points: 10, neckRadius: 16 },
] as const;
const ROW_WIDTH = 440;
const MISS_FADE = 0.6;

export interface Bottle {
  /** Where the bottle's neck is. */
  x: number;
  y: number;
  /** How close to the neck a ring must land to catch it. */
  neckRadius: number;
  points: number;
  ringed: boolean;
}

export interface Flight {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Seconds since the ring left the thrower's hand. */
  time: number;
}

export interface Miss {
  x: number;
  y: number;
  age: number;
}

export interface RingTossState {
  bottles: Bottle[];
  flight: Flight | null;
  misses: Miss[];
  rings: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): RingTossState {
  const spacing = ROW_WIDTH / (BOTTLES_PER_ROW - 1);
  const left = (WIDTH - ROW_WIDTH) / 2;
  const bottles = ROWS.flatMap((row) =>
    Array.from({ length: BOTTLES_PER_ROW }, (_, i) => ({
      x: left + spacing * i,
      y: row.y,
      neckRadius: row.neckRadius,
      points: row.points,
      ringed: false,
    })),
  );
  return { bottles, flight: null, misses: [], rings: RINGS_PER_ROUND, score: 0, phase: 'playing' };
}

/** The free bottle whose neck catches a ring landing at (x, y), if any. */
export function bottleAt(state: RingTossState, x: number, y: number): Bottle | undefined {
  let caught: Bottle | undefined;
  let closest = Infinity;
  for (const bottle of state.bottles) {
    const distance = Math.hypot(x - bottle.x, y - bottle.y);
    if (!bottle.ringed && distance <= bottle.neckRadius && distance < closest) {
      caught = bottle;
      closest = distance;
    }
  }
  return caught;
}

/** Throws one ring towards (x, y). Returns false if no ring was thrown. */
export function throwRing(state: RingTossState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.rings === 0 || state.flight) return false;
  state.flight = { fromX: THROWER.x, fromY: THROWER.y, toX: x, toY: y, time: 0 };
  state.rings -= 1;
  return true;
}

/** Where a ring in flight is now, and how high above the ground it is. */
export function ringPosition(flight: Flight): { x: number; y: number; height: number } {
  const t = Math.min(flight.time / FLIGHT_TIME, 1);
  return {
    x: flight.fromX + (flight.toX - flight.fromX) * t,
    y: flight.fromY + (flight.toY - flight.fromY) * t,
    height: Math.sin(t * Math.PI) * 120,
  };
}

/** Advances the game by `dt` seconds. */
export function step(state: RingTossState, dt: number): void {
  for (const miss of state.misses) miss.age += dt;
  state.misses = state.misses.filter((m) => m.age < MISS_FADE);

  if (state.flight) {
    state.flight.time += dt;
    if (state.flight.time >= FLIGHT_TIME) {
      const { toX, toY } = state.flight;
      const bottle = bottleAt(state, toX, toY);
      if (bottle) {
        bottle.ringed = true;
        state.score += bottle.points;
      } else {
        state.misses.push({ x: toX, y: toY, age: 0 });
      }
      state.flight = null;
    }
  }

  if (state.rings === 0 && !state.flight) state.phase = 'over';
}

function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function draw(ctx: CanvasRenderingContext2D, state: RingTossState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // The table the bottles stand on.
  ctx.fillStyle = colors.wood;
  ctx.fillRect(WIDTH / 2 - ROW_WIDTH / 2 - 50, ROWS[0].y - 20, ROW_WIDTH + 100, 340 - ROWS[0].y);

  for (const bottle of state.bottles) {
    const scale = bottle.neckRadius / ROWS[ROWS.length - 1].neckRadius;
    const bodyWidth = 26 * scale;
    const bodyHeight = 44 * scale;
    const neckWidth = 8 * scale;
    ctx.fillStyle = colors.water;
    ctx.fillRect(bottle.x - bodyWidth / 2, bottle.y + 14 * scale, bodyWidth, bodyHeight);
    ctx.fillRect(bottle.x - neckWidth / 2, bottle.y, neckWidth, 16 * scale);
    ctx.fillStyle = colors.surface;
    ctx.fillRect(bottle.x - neckWidth / 2, bottle.y - 2, neckWidth, 4);
    if (bottle.ringed) {
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      drawRing(ctx, bottle.x, bottle.y + 14 * scale, bottle.neckRadius + 4);
    }
  }

  ctx.strokeStyle = colors.danger;
  ctx.lineWidth = 3;
  for (const miss of state.misses) {
    ctx.globalAlpha = 1 - miss.age / MISS_FADE;
    drawRing(ctx, miss.x, miss.y, 16);
  }
  ctx.globalAlpha = 1;

  // Aim marker.
  if (state.phase === 'playing') {
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(aim.x - 8, aim.y);
    ctx.lineTo(aim.x + 8, aim.y);
    ctx.moveTo(aim.x, aim.y - 8);
    ctx.lineTo(aim.x, aim.y + 8);
    ctx.stroke();
  }

  if (state.flight) {
    const ring = ringPosition(state.flight);
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 4;
    drawRing(ctx, ring.x, ring.y - ring.height, 16);
  }

  // The thrower's hand, holding the next ring.
  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.arc(THROWER.x, THROWER.y, 20, 0, Math.PI * 2);
  ctx.fill();
  if (state.rings > 0 && !state.flight) {
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 4;
    drawRing(ctx, THROWER.x, THROWER.y - 10, 16);
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Rings ${state.rings}/${RINGS_PER_ROUND}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of rings! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const ringToss: CarnivalGame = {
  id: 'ring-toss',
  name: 'Ring Toss',
  description: 'Land rings on the bottle necks. Bottles further back score more.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: WIDTH / 2, y: HEIGHT / 2 };

    const toCanvas = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    const onMove = (event: PointerEvent) => Object.assign(aim, toCanvas(event));
    const onDown = (event: PointerEvent) => {
      Object.assign(aim, toCanvas(event));
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
      } else {
        throwRing(state, aim.x, aim.y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(ringToss.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, aim);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default ringToss;
