import { integer, type Direction, type Round } from './catalog.ts';

export interface Merge extends Round {
  id: '2048';
  tiles: number[];
}

function spawn(tiles: number[]) {
  const empty = tiles.flatMap((value, i) => value === 0 ? [i] : []);
  if (empty.length) tiles[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < .9 ? 2 : 4;
}

export function newMerge(): Merge {
  const tiles = Array<number>(16).fill(0);
  spawn(tiles); spawn(tiles);
  return { id: '2048', score: 0, result: '', tiles };
}

function indices(line: number, direction: Direction) {
  const vertical = direction === 'up' || direction === 'down';
  const positions = Array.from({ length: 4 }, (_, step) => vertical ? step * 4 + line : line * 4 + step);
  return direction === 'right' || direction === 'down' ? positions.reverse() : positions;
}

function canMove(tiles: number[]) {
  return tiles.some((value, i) => value === 0 || (i % 4 < 3 && value === tiles[i + 1]) || (i < 12 && value === tiles[i + 4]));
}

export function slide(game: Merge, direction: Direction) {
  if (game.result) return;
  let moved = false;
  for (let line = 0; line < 4; line++) {
    const positions = indices(line, direction);
    const values = positions.map(i => game.tiles[i]).filter(Boolean);
    const merged: number[] = [];
    for (let i = 0; i < values.length; i++) {
      let value = values[i];
      if (value === values[i + 1]) { value *= 2; game.score += value; i++; }
      merged.push(value);
    }
    positions.forEach((pos, i) => {
      const value = merged[i] ?? 0;
      if (game.tiles[pos] !== value) moved = true;
      game.tiles[pos] = value;
    });
  }
  if (game.tiles.includes(2048)) { game.result = '2048 reached'; return; }
  if (moved) spawn(game.tiles);
  if (!canMove(game.tiles)) game.result = 'No moves left';
}

export function validMerge(s: Merge) {
  return Array.isArray(s.tiles) && s.tiles.length === 16
    && s.tiles.every(v => integer(v, 0, 2048) && (v === 0 || (v >= 2 && (v & (v - 1)) === 0)));
}
