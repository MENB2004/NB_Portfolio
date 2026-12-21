import { integer, shuffled, type Round } from './catalog.ts';

export interface Mines extends Round {
  id: 'mines';
  level: number;
  size: number;
  mineCount: number;
  seeded: boolean;
  mines: number[];
  revealed: number[];
  flagged: number[];
  counts: number[];
}

export const minesSpec = (level: number) => {
  const size = Math.min(10, 5 + level);
  const mineCount = Math.min(size * size - 9, 4 + level * 2 + Math.floor(level * level * 0.45));
  return { size, mineCount };
};

export function newMines(level = 1): Mines {
  const { size, mineCount } = minesSpec(level);
  const total = size * size;
  return {
    id: 'mines',
    score: 0,
    result: '',
    level,
    size,
    mineCount,
    seeded: false,
    mines: [],
    revealed: Array(total).fill(0),
    flagged: Array(total).fill(0),
    counts: Array(total).fill(0),
  };
}

export function validMines(s: Mines): boolean {
  const total = s.size * s.size;
  return (
    integer(s.level, 1, 999) &&
    integer(s.size, 5, 10) &&
    integer(s.mineCount, 1, total - 1) &&
    typeof s.seeded === 'boolean' &&
    Array.isArray(s.mines) &&
    Array.isArray(s.revealed) &&
    s.revealed.length === total &&
    Array.isArray(s.flagged) &&
    s.flagged.length === total &&
    Array.isArray(s.counts) &&
    s.counts.length === total
  );
}

function neighbors(i: number, size: number): number[] {
  const r = Math.floor(i / size);
  const c = i % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push(nr * size + nc);
    }
  }
  return out;
}

function seedBoard(s: Mines, safeIndex: number) {
  const total = s.size * s.size;
  const safeSet = new Set([safeIndex, ...neighbors(safeIndex, s.size)]);
  const pool: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!safeSet.has(i)) pool.push(i);
  }
  s.mines = shuffled(pool).slice(0, Math.min(s.mineCount, pool.length));
  const mineSet = new Set(s.mines);
  s.counts = Array(total).fill(0);
  for (let i = 0; i < total; i++) {
    if (mineSet.has(i)) {
      s.counts[i] = -1;
      continue;
    }
    s.counts[i] = neighbors(i, s.size).filter(n => mineSet.has(n)).length;
  }
  s.seeded = true;
}

export function toggleFlag(s: Mines, i: number): boolean {
  if (s.result || !integer(i, 0, s.size * s.size - 1) || s.revealed[i]) return false;
  s.flagged[i] = s.flagged[i] ? 0 : 1;
  return true;
}

export function revealCell(s: Mines, i: number): 'none' | 'open' | 'boom' | 'clear' {
  if (s.result || !integer(i, 0, s.size * s.size - 1) || s.revealed[i] || s.flagged[i]) return 'none';
  if (!s.seeded) seedBoard(s, i);

  if (s.mines.includes(i)) {
    for (const m of s.mines) s.revealed[m] = 1;
    s.result = 'Mine hit';
    return 'boom';
  }

  const stack = [i];
  let opened = 0;
  while (stack.length) {
    const cur = stack.pop()!;
    if (s.revealed[cur] || s.flagged[cur]) continue;
    s.revealed[cur] = 1;
    opened += 1;
    if (s.counts[cur] === 0) {
      for (const n of neighbors(cur, s.size)) {
        if (!s.revealed[n]) stack.push(n);
      }
    }
  }
  s.score += opened * (4 + s.level);

  const safeRemaining = s.size * s.size - s.mines.length - s.revealed.filter(Boolean).length;
  if (safeRemaining === 0) {
    s.score += 60 + s.level * 25;
    s.result = 'Field cleared';
    return 'clear';
  }
  return 'open';
}
