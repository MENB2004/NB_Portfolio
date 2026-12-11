export const ink = '#06080d';
export const grid = '#182128';
export const green = '#8ef8ae';
export const purple = '#ad8cff';
export const pink = '#ff77c9';

export function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, size: number) {
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = grid;
  for (let x = 0; x <= w; x += size) ctx.fillRect(x, 0, 1, h);
  for (let y = 0; y <= h; y += size) ctx.fillRect(0, y, w, 1);
}

export function sprite(ctx: CanvasRenderingContext2D, pattern: readonly string[], x: number, y: number, color: string, scale = 1) {
  ctx.fillStyle = color;
  for (let row = 0; row < pattern.length; row++) {
    for (let col = 0; col < pattern[row].length; col++) {
      if (pattern[row][col] === '#') ctx.fillRect(Math.round(x) + col * scale, Math.round(y) + row * scale, scale, scale);
    }
  }
}

export const alienSprite = ['..#...#..', '...#.#...', '..#####..', '.##.#.##.', '#########', '#.#####.#', '#.#...#.#', '...#.#...'];
export const shipSprite = ['....#....', '....#....', '...###...', '.#.###.#.', '#########', '###...###'];
