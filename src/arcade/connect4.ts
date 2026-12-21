import { integer, type Round } from './catalog.ts';

export interface Connect4 extends Round {
  id: 'connect4';
  level: number;
  cells: number[]; // 0 empty, 1 player, 2 cpu
  thinking: number;
  winLine: number[];
}

export const C4_COLS = 7;
export const C4_ROWS = 6;

export function newConnect4(level = 1): Connect4 {
  return {
    id: 'connect4',
    score: 0,
    result: '',
    level,
    cells: Array(C4_COLS * C4_ROWS).fill(0),
    thinking: 0,
    winLine: [],
  };
}

export function validConnect4(s: Connect4): boolean {
  return (
    integer(s.level, 1, 999) &&
    Array.isArray(s.cells) &&
    s.cells.length === C4_COLS * C4_ROWS &&
    s.cells.every(v => integer(v, 0, 2)) &&
    Array.isArray(s.winLine)
  );
}

function findRow(cells: number[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (cells[r * C4_COLS + col] === 0) return r;
  }
  return -1;
}

function findWinLine(cells: number[], player: number): number[] {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      if (cells[r * C4_COLS + c] !== player) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * C4_COLS + c];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= C4_ROWS || nc < 0 || nc >= C4_COLS || cells[nr * C4_COLS + nc] !== player) break;
          line.push(nr * C4_COLS + nc);
        }
        if (line.length === 4) return line;
      }
    }
  }
  return [];
}

function validCols(cells: number[]): number[] {
  const cols: number[] = [];
  for (let c = 0; c < C4_COLS; c++) {
    if (findRow(cells, c) >= 0) cols.push(c);
  }
  return cols;
}

function scoreCol(cells: number[], col: number, level: number): number {
  const r = findRow(cells, col);
  if (r < 0) return -99999;
  const idx = r * C4_COLS + col;
  // Immediate CPU win
  const simCpu = [...cells];
  simCpu[idx] = 2;
  if (findWinLine(simCpu, 2).length) return 10000;
  // Block player win
  const simPl = [...cells];
  simPl[idx] = 1;
  if (findWinLine(simPl, 1).length) return 5000;

  let score = 0;
  // Prefer center columns more at higher levels
  score += (3 - Math.abs(3 - col)) * (level >= 2 ? 14 : 6);
  // Check if dropping here gives player a winning spot above
  if (level >= 2 && r > 0) {
    simCpu[(r - 1) * C4_COLS + col] = 1;
    if (findWinLine(simCpu, 1).length) score -= 900;
  }
  // Reward extending CPU pairs/triples
  if (level >= 3) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      let own = 0;
      for (const s of [-1, 1]) {
        for (let k = 1; k <= 3; k++) {
          const nr = r + dr * k * s;
          const nc = col + dc * k * s;
          if (nr < 0 || nr >= C4_ROWS || nc < 0 || nc >= C4_COLS) break;
          if (cells[nr * C4_COLS + nc] === 2) own += 1;
          else if (cells[nr * C4_COLS + nc] === 1) break;
        }
      }
      score += own * 22;
    }
  }
  return score + Math.random() * (level === 1 ? 80 : 12);
}

export function dropPlayerDisc(s: Connect4, col: number): 'none' | 'drop' | 'win' | 'draw' {
  if (s.result || s.thinking > 0 || !integer(col, 0, C4_COLS - 1)) return 'none';
  const r = findRow(s.cells, col);
  if (r < 0) return 'none';
  s.cells[r * C4_COLS + col] = 1;
  const line = findWinLine(s.cells, 1);
  if (line.length) {
    s.winLine = line;
    s.score += 100 + s.level * 40;
    s.result = 'You win';
    return 'win';
  }
  if (validCols(s.cells).length === 0) {
    s.score += 35;
    s.result = 'Draw';
    return 'draw';
  }
  s.thinking = 320;
  return 'drop';
}

export function tickConnect4(s: Connect4, ms: number): 'none' | 'drop' | 'loss' | 'draw' {
  if (s.result || s.thinking <= 0) return 'none';
  s.thinking = Math.max(0, s.thinking - ms);
  if (s.thinking > 0) return 'none';
  const cols = validCols(s.cells);
  if (cols.length === 0) {
    s.result = 'Draw';
    return 'draw';
  }
  let bestCol = cols[0];
  let bestScore = -Infinity;
  for (const col of cols) {
    const val = scoreCol(s.cells, col, s.level);
    if (val > bestScore) {
      bestScore = val;
      bestCol = col;
    }
  }
  const r = findRow(s.cells, bestCol);
  s.cells[r * C4_COLS + bestCol] = 2;
  const line = findWinLine(s.cells, 2);
  if (line.length) {
    s.winLine = line;
    s.result = 'CPU wins';
    return 'loss';
  }
  if (validCols(s.cells).length === 0) {
    s.score += 35;
    s.result = 'Draw';
    return 'draw';
  }
  return 'drop';
}
