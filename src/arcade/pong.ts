import { integer, type Control, type Round } from './catalog.ts';
import { green, ink, pink } from './pixels.ts';

const width = 320, height = 192, halfPaddle = 17, radius = 3;
export const clampPaddle = (v: number) => Math.min(height - halfPaddle, Math.max(halfPaddle, v));

export interface Pong extends Round {
  id: 'pong';
  level: number;
  player: number;
  cpu: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  you: number;
  opponent: number;
  returns: number;
  serve: number;
}

function serve(s: Pong, direction: number) {
  s.x = width / 2; s.y = height / 2;
  s.vx = direction * (98 + s.level * 12 + Math.min(32, (s.you + s.opponent) * 4));
  s.vy = (Math.random() < .5 ? -1 : 1) * (30 + Math.random() * 28);
  s.serve = 700;
}

export function newPong(level = 1): Pong {
  const s: Pong = { id: 'pong', level, score: 0, result: '', player: 96, cpu: 96, x: 160, y: 96, vx: 0, vy: 0, you: 0, opponent: 0, returns: 0, serve: 0 };
  serve(s, -1);
  return s;
}

export function nudgePaddle(s: Pong, control: Control) {
  if (control === 'up') s.player = clampPaddle(s.player - 5);
  if (control === 'down') s.player = clampPaddle(s.player + 5);
}

export function tickPong(s: Pong, ms: number, held: ReadonlySet<Control>) {
  const dt = ms / 1000;
  const dir = Number(held.has('down')) - Number(held.has('up'));
  s.player = clampPaddle(s.player + dir * 208 * dt);
  // The final opponent leads the ball, while earlier opponents track its current position.
  const lead = s.level === 3 && s.vx > 0 ? s.vy * Math.min(.18, (width - s.x) / s.vx) : 0;
  const target = s.vx > 0 ? s.y + lead : height / 2;
  const speed = (46 + 19 * s.level + Math.min(30, 3 * (s.you + s.opponent))) * dt;
  s.cpu = clampPaddle(s.cpu + Math.max(-speed, Math.min(speed, target - s.cpu)));
  if (s.serve > 0) { s.serve -= ms; return; }
  const lastX = s.x;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.y < radius || s.y > height - radius) {
    s.y = Math.max(radius, Math.min(height - radius, s.y));
    s.vy = -s.vy;
  }
  const left = s.vx < 0 && lastX >= 17 && s.x <= 17;
  const right = s.vx > 0 && lastX <= width - 17 && s.x >= width - 17;
  const paddle = left ? s.player : s.cpu;
  if ((left || right) && Math.abs(s.y - paddle) <= halfPaddle + radius) {
    const angle = Math.max(-1, Math.min(1, (s.y - paddle) / halfPaddle)) * 1.02;
    const velocity = Math.min(250, Math.hypot(s.vx, s.vy) + 9);
    s.x = left ? 17 : width - 17;
    s.vx = (left ? 1 : -1) * velocity * Math.cos(angle);
    s.vy = velocity * Math.sin(angle);
    if (left) { s.returns++; s.score += 5; }
  }
  if (s.x >= -radius && s.x <= width + radius) return;
  const playerPoint = s.x > width;
  if (playerPoint) { s.you++; s.score += 100; } else s.opponent++;
  if (s.you === 5 || s.opponent === 5) s.result = s.you === 5 ? 'You win' : 'Game over';
  else serve(s, playerPoint ? 1 : -1);
}

export function drawPong(ctx: CanvasRenderingContext2D, s: Pong) {
  ctx.fillStyle = ink; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#514261';
  for (let y = 3; y < height; y += 12) ctx.fillRect(159, y, 2, 6);
  ctx.fillStyle = '#635871'; ctx.fillRect(0, 0, width, 1); ctx.fillRect(0, height - 1, width, 1);
  ctx.fillStyle = green; ctx.fillRect(8, Math.round(s.player - halfPaddle), 6, 2 * halfPaddle);
  ctx.fillStyle = pink; ctx.fillRect(width - 14, Math.round(s.cpu - halfPaddle), 6, 2 * halfPaddle);
  ctx.fillStyle = '#fff2fe'; ctx.fillRect(Math.round(s.x - radius), Math.round(s.y - radius), 2 * radius, 2 * radius);
  ctx.font = 'bold 23px monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#65a87b'; ctx.fillText(String(s.you), 143, 32);
  ctx.textAlign = 'left'; ctx.fillStyle = '#b06398'; ctx.fillText(String(s.opponent), 177, 32);
}

export function validPong(s: Pong) {
  return integer(s.level, 1, 3) && [s.player,s.cpu,s.x,s.y,s.vx,s.vy,s.serve].every(Number.isFinite)
    && integer(s.you, 0, 5) && integer(s.opponent, 0, 5) && integer(s.returns, 0, Number.MAX_SAFE_INTEGER);
}
