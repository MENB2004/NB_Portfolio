import { integer, type Control, type Round } from './catalog.ts';
import { drawGrid, green, pink, purple } from './pixels.ts';

export interface DinoObstacle {
  x: number;
  w: number;
  h: number;
  kind: 'spike' | 'drone';
  y: number;
}

export interface Dino extends Round {
  id: 'dino';
  y: number;
  vy: number;
  duck: boolean;
  obstacles: DinoObstacle[];
  distance: number;
  spawn: number;
  clock: number;
}

const W = 300;
const H = 176;
const GROUND = 148;
const X = 42;

export const dinoLevel = (s: Dino) => 1 + Math.floor(s.distance / 120);

export function newDino(): Dino {
  return {
    id: 'dino',
    score: 0,
    result: '',
    y: GROUND,
    vy: 0,
    duck: false,
    obstacles: [{ x: 245, w: 12, h: 20, kind: 'spike', y: GROUND - 20 }],
    distance: 0,
    spawn: 0.9,
    clock: 0,
  };
}

export function validDino(s: Dino): boolean {
  return (
    typeof s.y === 'number' &&
    Number.isFinite(s.y) &&
    typeof s.vy === 'number' &&
    Number.isFinite(s.vy) &&
    typeof s.duck === 'boolean' &&
    integer(Math.floor(s.distance), 0, 1000000) &&
    Array.isArray(s.obstacles) &&
    s.obstacles.length <= 10
  );
}

export function dinoControl(s: Dino, key: Control) {
  if (s.result) return;
  if ((key === 'up' || key === 'action') && s.y >= GROUND - 1) {
    s.vy = -295;
    s.duck = false;
  } else if (key === 'down') {
    s.duck = true;
    if (s.y < GROUND) s.vy = Math.max(s.vy, 240);
  }
}

export function tickDino(s: Dino, ms: number, held: ReadonlySet<Control>) {
  if (s.result) return;
  const dt = ms / 1000;
  s.clock += dt;
  s.duck = held.has('down') && s.y >= GROUND - 1;

  const level = dinoLevel(s);
  const speed = 128 + Math.min(level - 1, 12) * 18;
  const prevDist = Math.floor(s.distance);
  s.distance += speed * dt * 0.16;
  const nextDist = Math.floor(s.distance);
  if (nextDist > prevDist) {
    s.score += (nextDist - prevDist) * level;
  }

  // Gravity & jump
  s.vy += 860 * dt;
  s.y += s.vy * dt;
  if (s.y > GROUND) {
    s.y = GROUND;
    s.vy = 0;
  }

  const pH = s.duck ? 13 : 24;
  const pW = s.duck ? 20 : 14;
  const pLeft = X + 2;
  const pTop = s.y - pH;

  for (const ob of s.obstacles) {
    ob.x -= speed * dt;
    if (
      pLeft < ob.x + ob.w - 2 &&
      pLeft + pW - 2 > ob.x + 1 &&
      pTop < ob.y + ob.h - 2 &&
      pTop + pH > ob.y + 2
    ) {
      s.result = 'Game over';
      return;
    }
  }

  s.obstacles = s.obstacles.filter(ob => ob.x + ob.w > -8);
  s.spawn -= dt;
  if (s.spawn <= 0) {
    const canDrone = level >= 2 && Math.random() < Math.min(0.45, 0.2 + level * 0.04);
    if (canDrone) {
      const high = Math.random() < 0.65;
      s.obstacles.push({ x: W + 10, w: 20, h: 12, kind: 'drone', y: high ? GROUND - 34 : GROUND - 18 });
    } else {
      const tall = Math.random() < 0.5;
      s.obstacles.push({ x: W + 10, w: tall ? 13 : 11, h: tall ? 26 : 18, kind: 'spike', y: GROUND - (tall ? 26 : 18) });
      if (level >= 3 && Math.random() < 0.42) {
        s.obstacles.push({ x: W + 24, w: 11, h: 18, kind: 'spike', y: GROUND - 18 });
      }
    }
    const baseDelay = Math.max(0.58, 1.35 - (level - 1) * 0.09);
    s.spawn = baseDelay + Math.random() * 0.5;
  }
}

export function drawDino(ctx: CanvasRenderingContext2D, s: Dino) {
  drawGrid(ctx, W, H, 16);

  // Horizon line
  ctx.fillStyle = '#332b45';
  ctx.fillRect(0, GROUND, W, 2);
  ctx.fillStyle = '#251e34';
  const scroll = Math.floor(s.clock * (120 + dinoLevel(s) * 18)) % 24;
  for (let x = -scroll; x < W; x += 24) {
    ctx.fillRect(x, GROUND + 7, 10, 2);
    ctx.fillRect(x + 14, GROUND + 14, 5, 2);
  }

  // Obstacles
  for (const ob of s.obstacles) {
    const x = Math.round(ob.x);
    const y = Math.round(ob.y);
    if (ob.kind === 'spike') {
      ctx.fillStyle = pink;
      ctx.fillRect(x + 3, y, ob.w - 6, ob.h);
      ctx.fillRect(x, y + 6, ob.w, ob.h - 6);
      ctx.fillStyle = '#ffd1ed';
      ctx.fillRect(x + 4, y + 2, 2, ob.h - 5);
    } else {
      ctx.fillStyle = purple;
      ctx.fillRect(x + 2, y + 3, ob.w - 4, 7);
      const wing = Math.sin(s.clock * 18) > 0 ? 0 : 3;
      ctx.fillStyle = '#e5d4ff';
      ctx.fillRect(x, y + wing, 5, 3);
      ctx.fillRect(x + ob.w - 5, y + wing, 5, 3);
      ctx.fillStyle = pink;
      ctx.fillRect(x + 2, y + 5, 3, 2);
    }
  }

  // Runner
  const rx = X;
  const ry = Math.round(s.y);
  ctx.fillStyle = green;
  if (s.duck) {
    ctx.fillRect(rx, ry - 12, 22, 10);
    ctx.fillStyle = '#0e1d14';
    ctx.fillRect(rx + 15, ry - 9, 2, 2);
    ctx.fillStyle = '#b4ffd0';
    ctx.fillRect(rx + 2, ry - 11, 14, 2);
  } else {
    ctx.fillRect(rx + 2, ry - 24, 14, 12);
    ctx.fillRect(rx + 1, ry - 13, 13, 9);
    ctx.fillStyle = '#0e1d14';
    ctx.fillRect(rx + 11, ry - 21, 2, 2);
    ctx.fillStyle = '#b4ffd0';
    ctx.fillRect(rx + 4, ry - 23, 10, 2);
    const step = s.y < GROUND ? 0 : Math.floor(s.clock * 14) % 2;
    ctx.fillStyle = green;
    ctx.fillRect(rx + 2, ry - 5, 4, step ? 3 : 5);
    ctx.fillRect(rx + 9, ry - 5, 4, step ? 5 : 3);
  }
}
