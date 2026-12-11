import { integer, shuffled, type Control, type Round } from './catalog.ts';
import { drawGrid, green, purple } from './pixels.ts';

const cols = 10, rows = 20, tile = 10;
const shapes = [
  ['....', '####', '....', '....'], ['##', '##'], ['.#.', '###', '...'], ['.##', '##.', '...'],
  ['##.', '.##', '...'], ['#..', '###', '...'], ['..#', '###', '...'],
];
const colors = ['', '#76dce3', '#f1ce79', '#b894ff', '#81eaa0', '#ff79b9', '#789bfd', '#f3a778', '#a992bd'];
const bag = () => shuffled([0, 1, 2, 3, 4, 5, 6]);
const emptyRow = () => Array<number>(cols).fill(0);

export interface Tetris extends Round {
  id: 'tetris';
  board: number[][];
  kind: number;
  rotation: number;
  x: number;
  y: number;
  queue: number[];
  rows: number;
  clock: number;
}

export function newTetris(): Tetris {
  const queue = bag();
  return { id: 'tetris', score: 0, result: '', board: Array.from({ length: rows }, emptyRow), kind: queue.shift()!, rotation: 0, x: 3, y: 0, queue, rows: 0, clock: 0 };
}

function cells(kind: number, rotation: number): [number, number][] {
  const shape = shapes[kind], points: [number, number][] = [];
  shape.forEach((row, y) => Array.from(row).forEach((ch, x) => {
    if (ch !== '#') return;
    let a = x, b = y;
    for (let i = 0; i < rotation; i++) [a, b] = [shape.length - 1 - b, a];
    points.push([a, b]);
  }));
  return points;
}

function fits(s: Tetris, x: number, y: number, rotation = s.rotation) {
  return cells(s.kind, rotation).every(([cx, cy]) => {
    const col = x + cx, row = y + cy;
    return col >= 0 && col < cols && row >= 0 && row < rows && s.board[row][col] === 0;
  });
}

export const tetrisLevel = (s: Tetris) => 1 + Math.floor(s.rows / 8);

function lock(s: Tetris) {
  for (const [x, y] of cells(s.kind, s.rotation)) s.board[s.y + y][s.x + x] = s.kind + 1;
  const kept = s.board.filter(row => row.includes(0)), count = rows - kept.length;
  s.score += ([0, 100, 300, 500, 800][count] ?? 0) * tetrisLevel(s);
  const previousLevel = tetrisLevel(s);
  s.rows += count;
  s.board = [...Array.from({ length: count }, emptyRow), ...kept];
  if (tetrisLevel(s) > previousLevel) {
    // A cleared line left space at the top for the rising row.
    const gap = (tetrisLevel(s) * 3) % cols;
    s.board.shift();
    s.board.push(Array.from({ length: cols }, (_, col) => col === gap ? 0 : 8));
  }
  s.kind = s.queue.shift()!;
  if (!s.queue.length) s.queue = bag();
  s.rotation = 0; s.x = 3; s.y = 0; s.clock = 0;
  if (!fits(s, s.x, s.y)) s.result = 'Game over';
}

export function moveBlock(s: Tetris, control: Control) {
  if (control === 'left' || control === 'right') {
    const x = s.x + (control === 'left' ? -1 : 1);
    if (fits(s, x, s.y)) s.x = x;
  } else if (control === 'up') {
    const rotation = (s.rotation + 1) % 4;
    for (const kick of [0, -1, 1, -2, 2]) {
      if (fits(s, s.x + kick, s.y, rotation)) { s.x += kick; s.rotation = rotation; break; }
    }
  } else if (control === 'down') {
    if (fits(s, s.x, s.y + 1)) { s.y++; s.score++; s.clock = 0; } else lock(s);
  } else {
    while (fits(s, s.x, s.y + 1)) { s.y++; s.score += 2; }
    lock(s);
  }
}

export function tickTetris(s: Tetris, ms: number) {
  s.clock += ms;
  const delay = Math.max(95, 700 - (tetrisLevel(s) - 1) * 65);
  if (s.clock < delay) return;
  s.clock -= delay;
  if (fits(s, s.x, s.y + 1)) s.y++;
  else lock(s);
}

export function drawTetris(ctx: CanvasRenderingContext2D, s: Tetris) {
  drawGrid(ctx, 100, 200, tile);
  const block = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * tile + 1, y * tile + 1, tile - 1, tile - 1);
    ctx.fillStyle = '#ffffff50';
    ctx.fillRect(x * tile + 2, y * tile + 2, tile - 3, 1);
  };
  s.board.forEach((row, y) => row.forEach((v, x) => { if (v) block(x, y, colors[v]); }));
  let shadow = s.y;
  while (fits(s, s.x, shadow + 1)) shadow++;
  for (const [x, y] of cells(s.kind, s.rotation)) {
    ctx.strokeStyle = purple;
    ctx.strokeRect((s.x + x) * tile + 2.5, (shadow + y) * tile + 2.5, 6, 6);
  }
  for (const [x, y] of cells(s.kind, s.rotation)) block(s.x + x, s.y + y, colors[s.kind + 1]);
  ctx.fillStyle = '#101019'; ctx.fillRect(100, 0, 56, 200);
  ctx.font = '8px monospace'; ctx.fillStyle = green; ctx.fillText('NEXT', 109, 20);
  for (const [x, y] of cells(s.queue[0], 0)) {
    ctx.fillStyle = colors[s.queue[0] + 1]; ctx.fillRect(109 + x * 8, 31 + y * 8, 7, 7);
  }
  ctx.fillStyle = '#ad9cbc'; ctx.fillText('LINES', 109, 85);
  ctx.fillStyle = '#fff'; ctx.fillText(String(s.rows), 109, 99);
}

export function validTetris(s: Tetris) {
  return Array.isArray(s.board) && s.board.length === rows && s.board.every(row => Array.isArray(row) && row.length === cols && row.every(v => integer(v, 0, 8)))
    && integer(s.kind, 0, 6) && integer(s.rotation, 0, 3) && integer(s.x, -3, 9) && integer(s.y, 0, 19)
    && Array.isArray(s.queue) && s.queue.length > 0 && s.queue.length <= 7 && s.queue.every(v => integer(v, 0, 6))
    && integer(s.rows, 0, Number.MAX_SAFE_INTEGER) && Number.isFinite(s.clock) && (s.result !== '' || fits(s, s.x, s.y));
}
