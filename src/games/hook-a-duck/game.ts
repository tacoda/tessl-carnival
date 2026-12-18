import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CASTS_PER_ROUND = 10;
/** Seconds the hook takes to reach the water. */
export const CAST_TIME = 0.5;
/** How close to a duck the hook must land to catch it. */
export const CATCH_RADIUS = 26;
/** The stream is an oval loop around the middle of the booth. */
export const STREAM = { x: WIDTH / 2, y: 280, rx: 300, ry: 140 } as const;
/** Radians per second the ducks float round the loop. */
export const DUCK_SPEED = 0.45;
/** The number on each duck's base, in order round the loop. */
export const DUCK_NUMBERS = [10, 20, 10, 50, 10, 20, 10, 30, 10, 100, 10, 20] as const;
const ROD_Y = 50;
const DUCK_RADIUS = 20;
const CATCH_FADE = 0.8;

export interface Duck {
  /** Where the duck is on the loop, in radians. */
  angle: number;
  /** The number on its base: what it scores. */
  points: number;
}

export interface Cast {
  x: number;
  y: number;
  /** Seconds since the hook started down. */
  time: number;
}

export interface Catch {
  x: number;
  y: number;
  /** The points scored, or 0 for a miss. */
  points: number;
  age: number;
}

export interface HookADuckState {
  ducks: Duck[];
  cast: Cast | null;
  catches: Catch[];
  casts: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): HookADuckState {
  const spacing = (Math.PI * 2) / DUCK_NUMBERS.length;
  const ducks = DUCK_NUMBERS.map((points, i) => ({ angle: spacing * i, points }));
  return { ducks, cast: null, catches: [], casts: CASTS_PER_ROUND, score: 0, phase: 'playing' };
}

export function duckPosition(duck: Duck): { x: number; y: number } {
  return {
    x: STREAM.x + STREAM.rx * Math.cos(duck.angle),
    y: STREAM.y + STREAM.ry * Math.sin(duck.angle),
  };
}

/** The duck closest to (x, y) within the catch radius, if any. */
export function duckAt(state: HookADuckState, x: number, y: number): Duck | undefined {
  let caught: Duck | undefined;
  let closest = Infinity;
  for (const duck of state.ducks) {
    const position = duckPosition(duck);
    const distance = Math.hypot(x - position.x, y - position.y);
    if (distance <= CATCH_RADIUS && distance < closest) {
      caught = duck;
      closest = distance;
    }
  }
  return caught;
}

/** Lowers the hook at (x, y). Returns false if no cast started. */
export function castHook(state: HookADuckState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.casts === 0 || state.cast) return false;
  state.cast = { x, y, time: 0 };
  state.casts -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: HookADuckState, dt: number): void {
  for (const duck of state.ducks) {
    duck.angle = (duck.angle + DUCK_SPEED * dt) % (Math.PI * 2);
  }

  if (state.cast) {
    state.cast.time += dt;
    if (state.cast.time >= CAST_TIME) {
      const { x, y } = state.cast;
      const duck = duckAt(state, x, y);
      const points = duck ? duck.points : 0;
      state.score += points;
      state.catches.push({ x, y, points, age: 0 });
      state.cast = null;
    }
  }

  for (const caught of state.catches) caught.age += dt;
  state.catches = state.catches.filter((c) => c.age < CATCH_FADE);

  if (state.casts === 0 && !state.cast) state.phase = 'over';
}

function drawDuck(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.ellipse(x, y, DUCK_RADIUS, DUCK_RADIUS * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 10, y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 16);
  ctx.lineTo(x + 28, y - 12);
  ctx.lineTo(x + 18, y - 9);
  ctx.fill();
  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.arc(x + 12, y - 16, 2, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: HookADuckState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // The stream: a loop of water round a wooden island.
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 80;
  ctx.beginPath();
  ctx.ellipse(STREAM.x, STREAM.y, STREAM.rx, STREAM.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colors.water;
  ctx.lineWidth = 64;
  ctx.stroke();
  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.ellipse(STREAM.x, STREAM.y, STREAM.rx - 40, STREAM.ry - 40, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const duck of state.ducks) {
    const { x, y } = duckPosition(duck);
    drawDuck(ctx, x, y);
  }

  // The rod along the top, and the line down to the hook.
  const hookX = state.cast ? state.cast.x : aim.x;
  const hookY = state.cast
    ? ROD_Y + (state.cast.y - ROD_Y) * Math.min(state.cast.time / CAST_TIME, 1)
    : ROD_Y + 20;
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(hookX - 60, ROD_Y - 6);
  ctx.lineTo(hookX, ROD_Y);
  ctx.stroke();
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hookX, ROD_Y);
  ctx.lineTo(hookX, hookY);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hookX, hookY + 6, 6, 0, Math.PI);
  ctx.stroke();

  // Where the hook will land.
  if (!state.cast && state.phase === 'playing') {
    ctx.strokeStyle = colors.text;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, CATCH_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'center';
  for (const caught of state.catches) {
    ctx.globalAlpha = 1 - caught.age / CATCH_FADE;
    ctx.fillStyle = caught.points > 0 ? colors.accent : colors.muted;
    ctx.fillText(
      caught.points > 0 ? `+${caught.points}` : 'Miss',
      caught.x,
      caught.y - 30 - caught.age * 40,
    );
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Casts ${state.casts}/${CASTS_PER_ROUND}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of casts! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const hookADuck: CarnivalGame = {
  id: 'hook-a-duck',
  name: 'Hook a Duck',
  description: 'Hook the rubber ducks as they float by. The number on each base is its score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: WIDTH / 2, y: STREAM.y + STREAM.ry };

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
        castHook(state, aim.x, aim.y);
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
        recordScore(hookADuck.id, state.score);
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

export default hookADuck;
