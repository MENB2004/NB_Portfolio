import { integer, type Control, type Round } from './catalog.ts';
import { green, ink, pink, purple } from './pixels.ts';

const width = 288, height = 192, radius = 3, paddleY = 174, halfPaddle = 22;
const colors = [pink, purple, '#85aafe', '#68d6cc', green];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const brickX = (i: number) => 9 + i % 8 * 34;
const brickY = (i: number) => 17 + Math.floor(i / 8) * 12;

export interface Breakout extends Round {
  id: 'breakout';
  level: number;
  lives: number;
  paddle: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  launched: boolean;
  bricks: number[];
}

export function newBreakout(level = 1): Breakout {
  const bricks = Array.from({ length: 40 }, (_, i) => {
    const row = Math.floor(i / 8), col = i % 8;
    if (level === 1) return row === 4 ? 0 : 1;
    if (level === 2) return (col + row) % 4 === 0 ? 0 : row < 2 ? 2 : 1;
    return row < 3 && (col === 0 || col === 7) ? 0 : (col + row) % 3 === 0 ? 2 : 1;
  });
  return { id: 'breakout', level, lives: 3, paddle: width / 2, x: width / 2, y: paddleY - 5,
    vx: 0, vy: 0, launched: false, bricks, score: 0, result: '' };
}

export function movePaddle(s: Breakout, x: number) {
  s.paddle = clamp(x, halfPaddle, width - halfPaddle);
  if (!s.launched) { s.x = s.paddle; s.y = paddleY - radius - 1; }
}

export function breakoutControl(s: Breakout, key: Control) {
  if (key === 'left' || key === 'right') movePaddle(s, s.paddle + (key === 'left' ? -5 : 5));
  if (key === 'action' && !s.launched) {
    s.launched = true;
    s.vx = (s.paddle < width / 2 ? 1 : -1) * (52 + s.level * 8);
    s.vy = -99 - s.level * 17;
  }
}

function ballStep(s: Breakout, dt: number) {
  const oldX = s.x, oldY = s.y;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.x < radius || s.x > width - radius) { s.x = clamp(s.x, radius, width - radius); s.vx *= -1; }
  if (s.y < radius) { s.y = radius; s.vy = Math.abs(s.vy); }
  if (s.vy > 0 && oldY + radius <= paddleY && s.y + radius >= paddleY && Math.abs(s.x - s.paddle) <= halfPaddle + radius) {
    const angle = clamp((s.x - s.paddle) / halfPaddle, -1, 1) * 1.05;
    const speed = Math.min(222, Math.hypot(s.vx, s.vy) + 3);
    s.y = paddleY - radius; s.vx = speed * Math.sin(angle); s.vy = -speed * Math.cos(angle);
  }
  for (let i = 0; i < s.bricks.length; i++) {
    if (!s.bricks[i]) continue;
    const x = brickX(i), y = brickY(i);
    if (s.x + radius < x || s.x - radius > x + 31 || s.y + radius < y || s.y - radius > y + 9) continue;
    if (oldX + radius <= x || oldX - radius >= x + 31) { s.vx *= -1; s.x = oldX; }
    else { s.vy *= -1; s.y = oldY; }
    s.bricks[i]--; s.score += 10 * s.level;
    if (!s.bricks.some(Boolean)) s.result = 'Wall cleared';
    return;
  }
  if (s.y > height + radius) {
    s.lives--; s.launched = false; movePaddle(s, s.paddle);
    if (!s.lives) s.result = 'Game over';
  }
}

export function tickBreakout(s: Breakout, ms: number, held: ReadonlySet<Control>) {
  const direction = Number(held.has('right')) - Number(held.has('left'));
  movePaddle(s, s.paddle + direction * 190 * ms / 1000);
  const steps = Math.max(1, Math.ceil(ms / 8));
  for (let i = 0; i < steps && s.launched && !s.result; i++) ballStep(s, ms / (1000 * steps));
}

export function drawBreakout(ctx: CanvasRenderingContext2D, s: Breakout) {
  ctx.fillStyle = ink; ctx.fillRect(0, 0, width, height);
  s.bricks.forEach((strength, i) => {
    if (!strength) return;
    const x = brickX(i), y = brickY(i);
    ctx.fillStyle = colors[Math.floor(i / 8)]; ctx.fillRect(x, y, 31, 9);
    if (strength === 2) { ctx.fillStyle = '#25192f'; ctx.fillRect(x + 3, y + 3, 25, 2); }
  });
  ctx.fillStyle = green; ctx.fillRect(Math.round(s.paddle) - halfPaddle, paddleY, halfPaddle * 2, 5);
  ctx.fillStyle = '#faf5ff'; ctx.fillRect(Math.round(s.x) - radius, Math.round(s.y) - radius, radius * 2, radius * 2);
}

export function validBreakout(s: Breakout) {
  return integer(s.level, 1, 3) && integer(s.lives, 0, 3) && typeof s.launched === 'boolean'
    && [s.paddle, s.x, s.y, s.vx, s.vy].every(Number.isFinite) && Array.isArray(s.bricks)
    && s.bricks.length === 40 && s.bricks.every(v => integer(v, 0, 2));
}
