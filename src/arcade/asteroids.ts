import { integer, type Control, type Round } from './catalog.ts';
import { drawGrid, green, pink, purple } from './pixels.ts';

export interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  size: 1 | 2 | 3;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface Asteroids extends Round {
  id: 'asteroids';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  level: number;
  lives: number;
  invuln: number;
  cooldown: number;
  rocks: Rock[];
  bullets: Bullet[];
}

const W = 288;
const H = 192;

function spawnWave(level: number): Rock[] {
  const count = Math.min(9, 3 + level);
  const rocks: Rock[] = [];
  for (let i = 0; i < count; i++) {
    const edge = i % 4;
    const x = edge === 0 ? 18 : edge === 1 ? W - 18 : Math.random() * W;
    const y = edge === 2 ? 18 : edge === 3 ? H - 18 : Math.random() * H;
    const ang = Math.random() * Math.PI * 2;
    const spd = 22 + Math.random() * 24 + (level - 1) * 7;
    rocks.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 15, size: 3 });
  }
  return rocks;
}

export function newAsteroids(level = 1): Asteroids {
  return {
    id: 'asteroids',
    score: 0,
    result: '',
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    level,
    lives: 3,
    invuln: 1.8,
    cooldown: 0,
    rocks: spawnWave(level),
    bullets: [],
  };
}

export function validAsteroids(s: Asteroids): boolean {
  return (
    integer(s.level, 1, 999) &&
    integer(s.lives, 0, 5) &&
    typeof s.x === 'number' &&
    typeof s.y === 'number' &&
    Array.isArray(s.rocks) &&
    Array.isArray(s.bullets)
  );
}

function wrap(val: number, max: number) {
  return (val % max + max) % max;
}

export function asteroidsControl(s: Asteroids, key: Control) {
  if (s.result) return;
  if (key === 'action' && s.cooldown <= 0 && s.bullets.length < 7) {
    s.bullets.push({
      x: s.x + Math.cos(s.angle) * 9,
      y: s.y + Math.sin(s.angle) * 9,
      vx: Math.cos(s.angle) * 230,
      vy: Math.sin(s.angle) * 230,
      life: 0.72,
    });
    s.cooldown = 0.16;
  }
}

export function tickAsteroids(s: Asteroids, ms: number, held: ReadonlySet<Control>) {
  if (s.result) return;
  const dt = ms / 1000;
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.invuln = Math.max(0, s.invuln - dt);

  if (held.has('left')) s.angle -= 3.8 * dt;
  if (held.has('right')) s.angle += 3.8 * dt;
  if (held.has('up')) {
    s.vx += Math.cos(s.angle) * 185 * dt;
    s.vy += Math.sin(s.angle) * 185 * dt;
  }
  if (held.has('action') && s.cooldown <= 0 && s.bullets.length < 7) {
    asteroidsControl(s, 'action');
  }

  s.vx *= Math.pow(0.45, dt);
  s.vy *= Math.pow(0.45, dt);
  s.x = wrap(s.x + s.vx * dt, W);
  s.y = wrap(s.y + s.vy * dt, H);

  for (const b of s.bullets) {
    b.x = wrap(b.x + b.vx * dt, W);
    b.y = wrap(b.y + b.vy * dt, H);
    b.life -= dt;
  }
  s.bullets = s.bullets.filter(b => b.life > 0);

  const spawned: Rock[] = [];
  for (const r of s.rocks) {
    r.x = wrap(r.x + r.vx * dt, W);
    r.y = wrap(r.y + r.vy * dt, H);
  }

  const deadRocks = new Set<number>();
  const deadBullets = new Set<number>();
  for (let bi = 0; bi < s.bullets.length; bi++) {
    const b = s.bullets[bi];
    for (let ri = 0; ri < s.rocks.length; ri++) {
      if (deadRocks.has(ri)) continue;
      const r = s.rocks[ri];
      if (Math.hypot(b.x - r.x, b.y - r.y) < r.r + 3) {
        deadRocks.add(ri);
        deadBullets.add(bi);
        s.score += (4 - r.size) * 20 + (s.level - 1) * 5;
        if (r.size > 1) {
          const nextSize = (r.size - 1) as 1 | 2;
          const nextR = nextSize === 2 ? 10 : 6;
          for (const spread of [-0.6, 0.6]) {
            const ang = Math.atan2(r.vy, r.vx) + spread;
            const spd = Math.hypot(r.vx, r.vy) * 1.25;
            spawned.push({ x: r.x, y: r.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: nextR, size: nextSize });
          }
        }
        break;
      }
    }
  }
  if (deadRocks.size) {
    s.rocks = [...s.rocks.filter((_, i) => !deadRocks.has(i)), ...spawned];
    s.bullets = s.bullets.filter((_, i) => !deadBullets.has(i));
  }

  if (s.rocks.length === 0) {
    s.score += 100 * s.level;
    s.result = 'Sector cleared';
    return;
  }

  if (s.invuln <= 0) {
    for (const r of s.rocks) {
      if (Math.hypot(s.x - r.x, s.y - r.y) < r.r + 5) {
        s.lives -= 1;
        if (s.lives <= 0) {
          s.result = 'Game over';
          return;
        }
        s.x = W / 2;
        s.y = H / 2;
        s.vx = 0;
        s.vy = 0;
        s.invuln = 2;
        break;
      }
    }
  }
}

export function drawAsteroids(ctx: CanvasRenderingContext2D, s: Asteroids) {
  drawGrid(ctx, W, H, 24);

  // Rocks
  ctx.lineWidth = 1.6;
  for (const r of s.rocks) {
    ctx.strokeStyle = r.size === 3 ? purple : r.size === 2 ? '#c7a4fa' : pink;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const wobble = r.r * (i % 2 === 0 ? 1 : 0.78);
      const px = r.x + Math.cos(a) * wobble;
      const py = r.y + Math.sin(a) * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Bullets
  ctx.fillStyle = '#fff5b8';
  for (const b of s.bullets) {
    ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3);
  }

  // Ship
  if (s.invuln <= 0 || Math.floor(s.invuln * 10) % 2 === 0) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.strokeStyle = green;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-7, -5.5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 5.5);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}
