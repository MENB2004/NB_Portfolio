import { integer, type Control, type Round } from './catalog.ts';
import { drawGrid, green, pink, purple } from './pixels.ts';

export interface FlappyPipe {
  x: number;
  gapY: number;
  gap: number;
  passed: boolean;
  phase: number;
}

export interface Flappy extends Round {
  id: 'flappy';
  y: number;
  vy: number;
  pipes: FlappyPipe[];
  gates: number;
  spawn: number;
  clock: number;
  started: boolean;
}

const W = 288;
const H = 192;
const BIRD_X = 68;
const BIRD_R = 6;

export const flappyLevel = (s: Flappy) => 1 + Math.floor(s.gates / 5);

export function newFlappy(): Flappy {
  return {
    id: 'flappy',
    score: 0,
    result: '',
    y: H * 0.48,
    vy: 0,
    pipes: [
      { x: 200, gapY: 96, gap: 68, passed: false, phase: 0 },
      { x: 325, gapY: 78, gap: 68, passed: false, phase: 1.4 },
    ],
    gates: 0,
    spawn: 0,
    clock: 0,
    started: false,
  };
}

export function validFlappy(s: Flappy): boolean {
  return (
    typeof s.y === 'number' &&
    Number.isFinite(s.y) &&
    typeof s.vy === 'number' &&
    Number.isFinite(s.vy) &&
    integer(s.gates, 0, 100000) &&
    typeof s.started === 'boolean' &&
    Array.isArray(s.pipes) &&
    s.pipes.length <= 8
  );
}

export function flappyControl(s: Flappy, key: Control) {
  if (s.result) return;
  if (key === 'action' || key === 'up') {
    s.started = true;
    s.vy = -175;
  }
}

export function tickFlappy(s: Flappy, ms: number) {
  if (s.result) return;
  const dt = ms / 1000;
  s.clock += dt;
  if (!s.started) {
    s.y = H * 0.48 + Math.sin(s.clock * 4) * 5;
    return;
  }

  const level = flappyLevel(s);
  const speed = 78 + Math.min(level - 1, 10) * 11;
  const gap = Math.max(44, 68 - (level - 1) * 3.2);
  const spacing = Math.max(96, 128 - (level - 1) * 3.5);
  const moveAmp = level >= 2 ? Math.min(20, 4 + (level - 2) * 3.5) : 0;

  s.vy += 470 * dt;
  s.y += s.vy * dt;

  for (const pipe of s.pipes) {
    pipe.x -= speed * dt;
    if (moveAmp > 0) {
      pipe.phase += dt * (1.2 + level * 0.12);
    }
    const offset = moveAmp > 0 ? Math.sin(pipe.phase) * moveAmp : 0;
    const center = Math.max(pipe.gap / 2 + 12, Math.min(H - pipe.gap / 2 - 12, pipe.gapY + offset));
    const topEnd = center - pipe.gap / 2;
    const botStart = center + pipe.gap / 2;

    if (!pipe.passed && pipe.x + 22 < BIRD_X - BIRD_R) {
      pipe.passed = true;
      s.gates += 1;
      s.score += 10 + (level - 1) * 5;
    }

    const hitX = BIRD_X + BIRD_R > pipe.x && BIRD_X - BIRD_R < pipe.x + 22;
    if (hitX && (s.y - BIRD_R < topEnd || s.y + BIRD_R > botStart)) {
      s.result = 'Game over';
      return;
    }
  }

  s.pipes = s.pipes.filter(p => p.x + 24 > 0);
  const rightMost = s.pipes.reduce((m, p) => Math.max(m, p.x), 0);
  if (rightMost < W - spacing + 22) {
    const gapY = 44 + Math.random() * (H - 88);
    s.pipes.push({ x: W + 16, gapY, gap, passed: false, phase: Math.random() * Math.PI * 2 });
  }

  if (s.y - BIRD_R < 0 || s.y + BIRD_R > H - 6) {
    s.result = 'Game over';
  }
}

export function drawFlappy(ctx: CanvasRenderingContext2D, s: Flappy) {
  drawGrid(ctx, W, H, 16);
  const level = flappyLevel(s);
  const moveAmp = level >= 2 ? Math.min(20, 4 + (level - 2) * 3.5) : 0;

  for (const pipe of s.pipes) {
    const offset = moveAmp > 0 ? Math.sin(pipe.phase) * moveAmp : 0;
    const center = Math.max(pipe.gap / 2 + 12, Math.min(H - pipe.gap / 2 - 12, pipe.gapY + offset));
    const topEnd = Math.round(center - pipe.gap / 2);
    const botStart = Math.round(center + pipe.gap / 2);
    const x = Math.round(pipe.x);
    const bodyColor = pipe.passed ? '#4f406b' : level >= 3 ? pink : purple;

    ctx.fillStyle = bodyColor;
    ctx.fillRect(x, 0, 22, topEnd);
    ctx.fillRect(x, botStart, 22, H - botStart - 6);
    ctx.fillStyle = '#ffffff44';
    ctx.fillRect(x + 2, 0, 3, topEnd);
    ctx.fillRect(x + 2, botStart, 3, H - botStart - 6);
    ctx.fillStyle = '#e9ddfa';
    ctx.fillRect(x - 2, topEnd - 6, 26, 6);
    ctx.fillRect(x - 2, botStart, 26, 6);
  }

  // Floor strip
  ctx.fillStyle = '#251e34';
  ctx.fillRect(0, H - 6, W, 6);
  ctx.fillStyle = green;
  ctx.fillRect(0, H - 6, W, 1);

  // Cyber bird
  const bx = Math.round(BIRD_X);
  const by = Math.round(s.y);
  ctx.fillStyle = green;
  ctx.fillRect(bx - 7, by - 5, 14, 10);
  ctx.fillStyle = '#d8ffe4';
  ctx.fillRect(bx - 5, by - 4, 8, 3);
  ctx.fillStyle = pink;
  ctx.fillRect(bx + 7, by - 1, 4, 3);
  ctx.fillStyle = '#0c1610';
  ctx.fillRect(bx + 3, by - 3, 2, 2);
  // Wing flap
  const wingOffset = s.vy < 0 ? 3 : -2;
  ctx.fillStyle = '#b9a1ff';
  ctx.fillRect(bx - 5, by + wingOffset - 2, 7, 4);

  if (!s.started) {
    ctx.fillStyle = '#e9ddfa';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TAP / SPACE TO FLY', W / 2, 26);
  }
}
