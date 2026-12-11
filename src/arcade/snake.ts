import { integer, type Direction, type Round } from './catalog.ts';
import { drawGrid, green, ink, pink } from './pixels.ts';

const cols = 20, rows = 16, cell = 12;
const vectors: Record<Direction, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const opposite: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface Snake extends Round {
  id: 'snake';
  body: number[];
  direction: Direction;
  turns: Direction[];
  food: number;
  gates: number[];
  clock: number;
}

export function newSnake(): Snake {
  const head = 8 * cols + 8;
  return { id: 'snake', score: 0, result: '', body: [head, head - 1, head - 2], gates: [], direction: 'right', turns: [], food: head + 3, clock: 0 };
}

export function steer(s: Snake, direction: Direction) {
  const last = s.turns[s.turns.length - 1] ?? s.direction;
  if (s.turns.length < 2 && direction !== last && direction !== opposite[last]) s.turns.push(direction);
}

export const snakeLevel = (s: Snake) => 1 + Math.floor(s.score / 40);

function placeGates(s: Snake) {
  const level = snakeLevel(s), head = s.body[0];
  const gates: number[] = [];
  const horizontal = level % 2 === 0;
  const length = Math.min(5, level);
  for (let i = 0; i < length; i++) {
    if (horizontal) gates.push(4 * cols + 3 + i, 11 * cols + 16 - i);
    else gates.push((3 + i) * cols + 5, (12 - i) * cols + 14);
  }
  // On level-up leave room for the current head, including its next two steps.
  s.gates = gates.filter(pos => !s.body.includes(pos) && Math.abs(pos % cols - head % cols)
    + Math.abs(Math.floor(pos / cols) - Math.floor(head / cols)) > 2);
}

export function tickSnake(s: Snake, ms: number) {
  const delay = Math.max(62, 170 - (snakeLevel(s) - 1) * 13);
  s.clock += ms;
  if (s.clock < delay) return;
  s.clock -= delay;
  s.direction = s.turns.shift() ?? s.direction;
  const [dx, dy] = vectors[s.direction];
  const x = s.body[0] % cols + dx, y = Math.floor(s.body[0] / cols) + dy;
  const head = y * cols + x, growing = head === s.food;
  const occupied = growing ? s.body : s.body.slice(0, -1);
  if (x < 0 || y < 0 || x >= cols || y >= rows || s.gates.includes(head) || occupied.includes(head)) {
    s.result = 'Game over';
    return;
  }
  s.body.unshift(head);
  if (!growing) { s.body.pop(); return; }
  s.score += 10;
  if (s.score % 40 === 0) placeGates(s);
  const empty = Array.from({ length: cols * rows }, (_, i) => i).filter(i => !s.body.includes(i) && !s.gates.includes(i));
  if (!empty.length) { s.result = 'Board cleared'; return; }
  s.food = empty[Math.floor(Math.random() * empty.length)];
}

export function drawSnake(ctx: CanvasRenderingContext2D, s: Snake) {
  drawGrid(ctx, cols * cell, rows * cell, cell);
  for (const pos of s.gates) {
    const x = pos % cols * cell, y = Math.floor(pos / cols) * cell;
    ctx.fillStyle = '#76629e'; ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    ctx.fillStyle = '#bf9dde'; ctx.fillRect(x + 2, y + 2, cell - 4, 2);
  }
  const fx = s.food % cols * cell, fy = Math.floor(s.food / cols) * cell;
  ctx.fillStyle = pink;
  ctx.fillRect(fx + 4, fy + 2, 4, 8);
  ctx.fillRect(fx + 2, fy + 4, 8, 4);
  ctx.fillStyle = '#d4ffd6';
  ctx.fillRect(fx + 7, fy + 1, 2, 2);
  s.body.forEach((pos, i) => {
    ctx.fillStyle = i === 0 ? green : i % 2 ? '#43b881' : '#52ca90';
    ctx.fillRect(pos % cols * cell + 1, Math.floor(pos / cols) * cell + 1, 10, 10);
  });
  const [dx, dy] = vectors[s.direction];
  const hx = s.body[0] % cols * cell + 5 + 3 * dx, hy = Math.floor(s.body[0] / cols) * cell + 5 + 3 * dy;
  ctx.fillStyle = ink;
  ctx.fillRect(hx + dy * 2, hy + dx * 2, 2, 2);
  ctx.fillRect(hx - dy * 2, hy - dx * 2, 2, 2);
}

export function validSnake(s: Snake) {
  const isDirection = (value: Direction) => Object.prototype.hasOwnProperty.call(vectors, value);
  return Array.isArray(s.body) && s.body.length >= 3 && s.body.length <= cols * rows && s.body.every(i => integer(i, 0, cols * rows - 1))
    && Array.isArray(s.gates) && s.gates.length <= 16 && s.gates.every(i => integer(i, 0, cols * rows - 1))
    && isDirection(s.direction) && Array.isArray(s.turns) && s.turns.length <= 2 && s.turns.every(isDirection)
    && integer(s.food, 0, cols * rows - 1) && Number.isFinite(s.clock);
}
