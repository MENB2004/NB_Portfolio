import { integer, type Round } from './catalog.ts';

export interface Lights extends Round {
  id: 'lights';
  level: number;
  lamps: boolean[];
  moves: number;
}

// Each board starts by applying legal presses to a dark grid, so every layout is solvable.
const patterns = [[0, 4, 7], [1, 4, 7, 9, 14], [0, 3, 6, 12, 17, 21, 23]];

function toggle(lamps: boolean[], index: number) {
  const width = Math.sqrt(lamps.length), col = index % width;
  const affected = [index];
  if (col > 0) affected.push(index - 1);
  if (col < width - 1) affected.push(index + 1);
  if (index >= width) affected.push(index - width);
  if (index + width < lamps.length) affected.push(index + width);
  for (const i of affected) lamps[i] = !lamps[i];
}

export function newLights(level = 1): Lights {
  const lamps = Array<boolean>((level + 2) ** 2).fill(false);
  for (const index of patterns[level - 1]) toggle(lamps, index);
  return { id: 'lights', level, lamps, moves: 0, score: 0, result: '' };
}

export function switchLamp(s: Lights, i: number) {
  if (s.result || !integer(i, 0, s.lamps.length - 1)) return false;
  toggle(s.lamps, i);
  s.moves++;
  if (s.lamps.every(on => !on)) {
    s.score += s.level * 100 + Math.max(0, 20 - s.moves) * 5;
    s.result = 'Lights out';
  }
  return true;
}

export function validLights(s: Lights) {
  return integer(s.level, 1, 3) && Array.isArray(s.lamps) && s.lamps.length === (s.level + 2) ** 2
    && s.lamps.every(v => typeof v === 'boolean') && integer(s.moves, 0, Number.MAX_SAFE_INTEGER);
}
