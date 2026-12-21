import { integer, type Control, type Round } from './catalog.ts';
import { drawGrid, green, pink, purple } from './pixels.ts';

export interface LaneCar {
  x: number;
  w: number;
}

export interface FroggerLane {
  row: number;
  dir: 1 | -1;
  speed: number;
  cars: LaneCar[];
}

export interface Frogger extends Round {
  id: 'frogger';
  col: number;
  row: number;
  level: number;
  lives: number;
  lanes: FroggerLane[];
}

const COLS = 9;
const ROWS = 8;
const CELL = 28;
const W = COLS * CELL;
const H = ROWS * CELL;

function buildLanes(level: number): FroggerLane[] {
  const lanes: FroggerLane[] = [];
  const laneRows = [1, 2, 3, 4, 5, 6];
  laneRows.forEach((row, idx) => {
    const dir: 1 | -1 = idx % 2 === 0 ? 1 : -1;
    const speed = 28 + (idx % 3) * 14 + (level - 1) * 9 + (row <= 2 ? 10 : 0);
    const count = row <= 3 && level >= 2 ? 3 : 2;
    const cars: LaneCar[] = [];
    for (let i = 0; i < count; i++) {
      cars.push({
        x: i * (W / count) + Math.random() * 24,
        w: row % 2 === 0 ? 34 : 24,
      });
    }
    lanes.push({ row, dir, speed, cars });
  });
  return lanes;
}

export function newFrogger(level = 1): Frogger {
  return {
    id: 'frogger',
    score: 0,
    result: '',
    col: 4,
    row: ROWS - 1,
    level,
    lives: 3,
    lanes: buildLanes(level),
  };
}

export function validFrogger(s: Frogger): boolean {
  return (
    integer(s.col, 0, COLS - 1) &&
    integer(s.row, 0, ROWS - 1) &&
    integer(s.level, 1, 999) &&
    integer(s.lives, 0, 5) &&
    Array.isArray(s.lanes)
  );
}

export function froggerControl(s: Frogger, key: Control) {
  if (s.result) return;
  if (key === 'up' || key === 'action') {
    if (s.row > 0) {
      s.row -= 1;
      s.score += 5;
    }
  } else if (key === 'down') {
    s.row = Math.min(ROWS - 1, s.row + 1);
  } else if (key === 'left') {
    s.col = Math.max(0, s.col - 1);
  } else if (key === 'right') {
    s.col = Math.min(COLS - 1, s.col + 1);
  }
  if (s.row === 0) {
    s.score += 80 + s.level * 25;
    s.result = 'Node reached';
  }
}

export function tickFrogger(s: Frogger, ms: number) {
  if (s.result) return;
  const dt = ms / 1000;
  const px = s.col * CELL + 5;
  const pw = CELL - 10;

  for (const lane of s.lanes) {
    for (const car of lane.cars) {
      car.x += lane.dir * lane.speed * dt;
      if (lane.dir === 1 && car.x > W + 8) car.x = -car.w - 8;
      if (lane.dir === -1 && car.x + car.w < -8) car.x = W + 8;

      if (lane.row === s.row && px < car.x + car.w - 2 && px + pw > car.x + 2) {
        s.lives -= 1;
        if (s.lives <= 0) {
          s.result = 'Game over';
          return;
        }
        s.col = 4;
        s.row = ROWS - 1;
        return;
      }
    }
  }
}

export function drawFrogger(ctx: CanvasRenderingContext2D, s: Frogger) {
  drawGrid(ctx, W, H, CELL);

  // Goal strip
  ctx.fillStyle = '#163322';
  ctx.fillRect(0, 0, W, CELL);
  ctx.fillStyle = green;
  ctx.fillRect(0, CELL - 2, W, 2);

  // Safe spawn strip
  ctx.fillStyle = '#161124';
  ctx.fillRect(0, (ROWS - 1) * CELL, W, CELL);

  // Traffic lanes
  for (const lane of s.lanes) {
    const y = lane.row * CELL;
    ctx.fillStyle = lane.row % 2 === 0 ? '#0c0b15' : '#090912';
    ctx.fillRect(0, y + 1, W, CELL - 2);
    const color = lane.row <= 2 ? pink : lane.row <= 4 ? purple : '#7ad2f0';
    for (const car of lane.cars) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(car.x), y + 5, car.w, CELL - 10);
      ctx.fillStyle = '#ffffff66';
      ctx.fillRect(Math.round(car.x) + 3, y + 7, car.w - 6, 3);
    }
  }

  // Packet player
  const fx = s.col * CELL + 5;
  const fy = s.row * CELL + 5;
  ctx.fillStyle = green;
  ctx.fillRect(fx, fy, CELL - 10, CELL - 10);
  ctx.fillStyle = '#0e1d14';
  ctx.fillRect(fx + 4, fy + 4, 3, 3);
  ctx.fillRect(fx + CELL - 17, fy + 4, 3, 3);
}
