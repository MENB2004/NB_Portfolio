import { integer, type Control, type Round } from './catalog.ts';
import { drawGrid, green, pink, purple } from './pixels.ts';

export interface DropItem {
  x: number;
  y: number;
  vy: number;
  kind: 'star' | 'gem' | 'meteor';
}

export interface Catcher extends Round {
  id: 'catcher';
  x: number;
  lives: number;
  caught: number;
  streak: number;
  spawn: number;
  items: DropItem[];
}

const W = 288;
const H = 192;
const PADDLE_W = 42;
const PADDLE_Y = H - 18;

export const catcherLevel = (s: Catcher) => 1 + Math.floor(s.caught / 8);
export const clampCatcher = (x: number) => Math.max(PADDLE_W / 2 + 4, Math.min(W - PADDLE_W / 2 - 4, x));

export function newCatcher(): Catcher {
  return {
    id: 'catcher',
    score: 0,
    result: '',
    x: W / 2,
    lives: 3,
    caught: 0,
    streak: 0,
    spawn: 0.35,
    items: [{ x: W / 2, y: 12, vy: 76, kind: 'star' }],
  };
}

export function validCatcher(s: Catcher): boolean {
  return (
    typeof s.x === 'number' &&
    integer(s.lives, 0, 5) &&
    integer(s.caught, 0, 100000) &&
    integer(s.streak, 0, 100000) &&
    Array.isArray(s.items) &&
    s.items.length <= 24
  );
}

export function catcherControl(s: Catcher, key: Control) {
  if (s.result) return;
  if (key === 'left') s.x = clampCatcher(s.x - 16);
  if (key === 'right') s.x = clampCatcher(s.x + 16);
}

export function tickCatcher(s: Catcher, ms: number, held: ReadonlySet<Control>) {
  if (s.result) return;
  const dt = ms / 1000;
  const move = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  if (move) s.x = clampCatcher(s.x + move * 205 * dt);

  const level = catcherLevel(s);
  const kept: DropItem[] = [];
  for (const item of s.items) {
    item.y += item.vy * dt;
    const hit =
      item.y >= PADDLE_Y - 5 &&
      item.y <= PADDLE_Y + 12 &&
      Math.abs(item.x - s.x) <= PADDLE_W / 2 + 5;

    if (hit) {
      if (item.kind === 'meteor') {
        s.lives -= 1;
        s.streak = 0;
        if (s.lives <= 0) {
          s.result = 'Game over';
          return;
        }
      } else {
        s.caught += 1;
        s.streak += 1;
        const mult = Math.min(5, 1 + Math.floor(s.streak / 4));
        s.score += (item.kind === 'gem' ? 25 : 10) * mult;
      }
      continue;
    }

    if (item.y > H + 8) {
      if (item.kind !== 'meteor') s.streak = 0;
      continue;
    }
    kept.push(item);
  }
  s.items = kept;

  s.spawn -= dt;
  if (s.spawn <= 0) {
    const roll = Math.random();
    const meteorChance = Math.min(0.42, 0.16 + (level - 1) * 0.045);
    const kind: DropItem['kind'] = roll < meteorChance ? 'meteor' : roll < meteorChance + 0.18 ? 'gem' : 'star';
    const spd = 72 + (level - 1) * 14 + Math.random() * 28;
    s.items.push({ x: 14 + Math.random() * (W - 28), y: -6, vy: spd, kind });
    s.spawn = Math.max(0.28, 0.85 - (level - 1) * 0.08) + Math.random() * 0.15;
  }
}

export function drawCatcher(ctx: CanvasRenderingContext2D, s: Catcher) {
  drawGrid(ctx, W, H, 16);

  // Falling items
  for (const item of s.items) {
    const x = Math.round(item.x);
    const y = Math.round(item.y);
    if (item.kind === 'star') {
      ctx.fillStyle = green;
      ctx.fillRect(x - 1, y - 5, 3, 11);
      ctx.fillRect(x - 5, y - 1, 11, 3);
      ctx.fillStyle = '#eafff0';
      ctx.fillRect(x - 1, y - 1, 3, 3);
    } else if (item.kind === 'gem') {
      ctx.fillStyle = purple;
      ctx.fillRect(x - 4, y - 3, 8, 6);
      ctx.fillRect(x - 2, y - 5, 4, 10);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 1, y - 2, 2, 2);
    } else {
      ctx.fillStyle = pink;
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#330c22';
      ctx.fillRect(x - 3, y - 2, 2, 2);
      ctx.fillRect(x + 1, y - 2, 2, 2);
      ctx.fillRect(x - 2, y + 2, 4, 2);
    }
  }

  // Catcher tray
  const px = Math.round(s.x - PADDLE_W / 2);
  ctx.fillStyle = green;
  ctx.fillRect(px, PADDLE_Y, PADDLE_W, 8);
  ctx.fillStyle = '#0e2418';
  ctx.fillRect(px + 3, PADDLE_Y + 1, PADDLE_W - 6, 3);
  ctx.fillStyle = '#ffffff80';
  ctx.fillRect(px + 1, PADDLE_Y + 6, PADDLE_W - 2, 1);

  if (s.streak >= 4) {
    ctx.fillStyle = purple;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`×${Math.min(5, 1 + Math.floor(s.streak / 4))} STREAK`, W / 2, 14);
  }
}
