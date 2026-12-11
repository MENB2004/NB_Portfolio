import { canAdvance, type Control, type GameId } from './catalog.ts';
import { drawSnake, newSnake, snakeLevel, steer, tickSnake, validSnake, type Snake } from './snake.ts';
import { drawTetris, moveBlock, newTetris, tetrisLevel, tickTetris, validTetris, type Tetris } from './tetris.ts';
import { drawPong, newPong, nudgePaddle, tickPong, validPong, type Pong } from './pong.ts';
import { drawSpace, newSpace, shipControl, tickSpace, validSpace, type Space } from './space.ts';
import { newMemory, newTicTacToe, tickMemory, tickTicTacToe, validMemory, validTicTacToe, type Memory, type TicTacToe } from './boards.ts';

import { breakoutControl, drawBreakout, newBreakout, tickBreakout, validBreakout, type Breakout } from './breakout.ts';
import { newMerge, slide, validMerge, type Merge } from './merge.ts';
import { newLights, validLights, type Lights } from './lights.ts';

export type Game = Snake | Tetris | Pong | Space | TicTacToe | Memory | Breakout | Merge | Lights;
const factories = { snake: newSnake, tetris: newTetris, pong: newPong, space: newSpace, tictactoe: newTicTacToe, memory: newMemory, breakout: newBreakout, '2048': newMerge, lights: newLights };
export const newGame = (id: GameId): Game => factories[id]();

export function restore(id: GameId, snapshot: unknown): Game | null {
  const s = snapshot as Game | null;
  if (!s || s.id !== id || typeof s.result !== 'string' || !Number.isSafeInteger(s.score) || s.score < 0) return null;
  switch (s.id) {
    // The first six games keep their original storage keys. Older rounds used the first board and opponent.
    case 'snake': { const round = { ...s, gates: s.gates ?? [] }; return validSnake(round) ? round : null; }
    case 'tetris': return validTetris(s) ? s : null;
    case 'breakout': return validBreakout(s) ? s : null;
    case '2048': return validMerge(s) ? s : null;
    case 'lights': return validLights(s) ? s : null;
    case 'pong': { const round = { ...s, level: s.level ?? 1 }; return validPong(round) ? round : null; }
    case 'space': return validSpace(s) ? s : null;
    case 'tictactoe': { const round = { ...s, level: s.level ?? 1 }; return validTicTacToe(round) ? round : null; }
    case 'memory': { const round = { ...s, level: s.level ?? 1 }; return validMemory(round) ? round : null; }
  }
}

export function control(s: Game, key: Control) {
  if (s.result) return;
  switch (s.id) {
    case 'snake': if (key !== 'action') steer(s, key); break;
    case 'tetris': moveBlock(s, key); break;
    case 'pong': nudgePaddle(s, key); break;
    case 'space': shipControl(s, key); break;
    case 'breakout': breakoutControl(s, key); break;
    case '2048': if (key !== 'action') slide(s, key); break;
  }
}

// Board games return true only when a visible tile or computer move changes.
export function advance(s: Game, ms: number, held: ReadonlySet<Control>): boolean {
  if (s.result) return false;
  switch (s.id) {
    case 'snake': tickSnake(s, ms); break;
    case 'tetris': tickTetris(s, ms); break;
    case 'pong': tickPong(s, ms, held); break;
    case 'space': tickSpace(s, ms, held); break;
    case 'breakout': tickBreakout(s, ms, held); break;
    case 'tictactoe': return tickTicTacToe(s, ms);
    case 'memory': return tickMemory(s, ms);
  }
  return false;
}

export const canvasSizes = { snake: [240,192], tetris: [156,200], pong: [320,192], space: [300,200], breakout: [288,192] } as const;
export function draw(ctx: CanvasRenderingContext2D, s: Game) {
  switch (s.id) {
    case 'snake': drawSnake(ctx, s); break;
    case 'tetris': drawTetris(ctx, s); break;
    case 'pong': drawPong(ctx, s); break;
    case 'space': drawSpace(ctx, s); break;
    case 'breakout': drawBreakout(ctx, s); break;
  }
}

export function nextRound(s: Game): Game {
  if (!('level' in s) || !canAdvance(s)) return newGame(s.id);
  const next = factories[s.id](s.level + 1);
  next.score = s.score;
  return next;
}

export function levelTitle(s: Game) {
  switch (s.id) {
    case 'snake': return 'Level ' + snakeLevel(s);
    case 'tetris': return 'Level ' + tetrisLevel(s);
    case 'space': return 'Wave ' + s.wave;
    case '2048': return 'Target 2048';
    default: return 'Level ' + s.level + ' of 3';
  }
}

export function detail(s: Game): [string, string] {
  switch (s.id) {
    case 'snake': return ['Fruit to level up', String(4 - (s.score / 10) % 4)];
    case 'tetris': return ['Lines to level up', String(8 - s.rows % 8)];
    case 'pong': return ['You / CPU', s.you + ' / ' + s.opponent];
    case 'space': return ['Invaders / lives', s.aliens.length + ' / ' + s.lives];
    case 'breakout': return ['Bricks / lives', s.bricks.filter(Boolean).length + ' / ' + s.lives];
    case '2048': return ['Highest tile', String(Math.max(...s.tiles))];
    case 'lights': return ['Moves', String(s.moves)];
    case 'tictactoe': return ['Turn', s.result ? 'Finished' : s.thinking > 0 ? 'CPU · O' : 'You · X'];
    case 'memory': return ['Pairs / moves', s.matched.length + ' of ' + s.deck.length / 2 + ' / ' + s.moves];
  }
}
