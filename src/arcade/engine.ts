import { canAdvance, type Control, type GameId } from './catalog.ts';
import { drawSnake, newSnake, snakeLevel, steer, tickSnake, validSnake, type Snake } from './snake.ts';
import { drawTetris, moveBlock, newTetris, tetrisLevel, tickTetris, validTetris, type Tetris } from './tetris.ts';
import { drawPong, newPong, nudgePaddle, tickPong, validPong, type Pong } from './pong.ts';
import { drawSpace, newSpace, shipControl, tickSpace, validSpace, type Space } from './space.ts';
import { newMemory, newTicTacToe, tickMemory, tickTicTacToe, validMemory, validTicTacToe, type Memory, type TicTacToe } from './boards.ts';
import { breakoutControl, drawBreakout, newBreakout, tickBreakout, validBreakout, type Breakout } from './breakout.ts';
import { newMerge, slide, validMerge, type Merge } from './merge.ts';
import { newLights, validLights, type Lights } from './lights.ts';
import { drawFlappy, flappyControl, flappyLevel, newFlappy, tickFlappy, validFlappy, type Flappy } from './flappy.ts';
import { dinoControl, dinoLevel, drawDino, newDino, tickDino, validDino, type Dino } from './dino.ts';
import { asteroidsControl, drawAsteroids, newAsteroids, tickAsteroids, validAsteroids, type Asteroids } from './asteroids.ts';
import { catcherControl, catcherLevel, drawCatcher, newCatcher, tickCatcher, validCatcher, type Catcher } from './catcher.ts';
import { drawFrogger, froggerControl, newFrogger, tickFrogger, validFrogger, type Frogger } from './frogger.ts';
import { minesSpec, newMines, validMines, type Mines } from './mines.ts';
import { newSimon, validSimon, type Simon } from './simon.ts';
import { newWhack, validWhack, whackGoal, type Whack } from './whack.ts';
import { newReaction, validReaction, type Reaction } from './reaction.ts';
import { cipherMaxWrong, newCipher, validCipher, type Cipher } from './cipher.ts';
import { newConnect4, validConnect4, type Connect4 } from './connect4.ts';

export type Game =
  | Snake | Tetris | Pong | Space | TicTacToe | Memory | Breakout | Merge | Lights
  | Flappy | Dino | Asteroids | Catcher | Frogger | Mines | Simon | Whack | Reaction | Cipher | Connect4;

const factories = {
  snake: newSnake,
  tetris: newTetris,
  pong: newPong,
  space: newSpace,
  tictactoe: newTicTacToe,
  memory: newMemory,
  breakout: newBreakout,
  '2048': newMerge,
  lights: newLights,
  flappy: newFlappy,
  dino: newDino,
  asteroids: newAsteroids,
  catcher: newCatcher,
  frogger: newFrogger,
  mines: newMines,
  simon: newSimon,
  whack: newWhack,
  reaction: newReaction,
  cipher: newCipher,
  connect4: newConnect4,
};

export const newGame = (id: GameId): Game => factories[id]();

export function restore(id: GameId, snapshot: unknown): Game | null {
  const s = snapshot as Game | null;
  if (!s || s.id !== id || typeof s.result !== 'string' || !Number.isSafeInteger(s.score) || s.score < 0) return null;
  switch (s.id) {
    // Legacy save keys remain backwards compatible.
    case 'snake': { const round = { ...s, gates: s.gates ?? [] }; return validSnake(round) ? round : null; }
    case 'tetris': return validTetris(s) ? s : null;
    case 'breakout': return validBreakout(s) ? s : null;
    case '2048': return validMerge(s) ? s : null;
    case 'lights': return validLights(s) ? s : null;
    case 'pong': { const round = { ...s, level: s.level ?? 1 }; return validPong(round) ? round : null; }
    case 'space': return validSpace(s) ? s : null;
    case 'tictactoe': { const round = { ...s, level: s.level ?? 1 }; return validTicTacToe(round) ? round : null; }
    case 'memory': { const round = { ...s, level: s.level ?? 1 }; return validMemory(round) ? round : null; }
    case 'flappy': return validFlappy(s) ? s : null;
    case 'dino': return validDino(s) ? s : null;
    case 'asteroids': return validAsteroids(s) ? s : null;
    case 'catcher': return validCatcher(s) ? s : null;
    case 'frogger': return validFrogger(s) ? s : null;
    case 'mines': return validMines(s) ? s : null;
    case 'simon': return validSimon(s) ? s : null;
    case 'whack': return validWhack(s) ? s : null;
    case 'reaction': return validReaction(s) ? s : null;
    case 'cipher': return validCipher(s) ? s : null;
    case 'connect4': return validConnect4(s) ? s : null;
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
    case 'flappy': flappyControl(s, key); break;
    case 'dino': dinoControl(s, key); break;
    case 'asteroids': asteroidsControl(s, key); break;
    case 'catcher': catcherControl(s, key); break;
    case 'frogger': froggerControl(s, key); break;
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
    case 'flappy': tickFlappy(s, ms); break;
    case 'dino': tickDino(s, ms, held); break;
    case 'asteroids': tickAsteroids(s, ms, held); break;
    case 'catcher': tickCatcher(s, ms, held); break;
    case 'frogger': tickFrogger(s, ms); break;
    case 'tictactoe': return tickTicTacToe(s, ms);
    case 'memory': return tickMemory(s, ms);
  }
  return false;
}

export const canvasSizes = {
  snake: [240, 192],
  tetris: [156, 200],
  pong: [320, 192],
  space: [300, 200],
  breakout: [288, 192],
  flappy: [288, 192],
  dino: [300, 176],
  asteroids: [288, 192],
  catcher: [288, 192],
  frogger: [252, 224],
} as const;

export function draw(ctx: CanvasRenderingContext2D, s: Game) {
  switch (s.id) {
    case 'snake': drawSnake(ctx, s); break;
    case 'tetris': drawTetris(ctx, s); break;
    case 'pong': drawPong(ctx, s); break;
    case 'space': drawSpace(ctx, s); break;
    case 'breakout': drawBreakout(ctx, s); break;
    case 'flappy': drawFlappy(ctx, s); break;
    case 'dino': drawDino(ctx, s); break;
    case 'asteroids': drawAsteroids(ctx, s); break;
    case 'catcher': drawCatcher(ctx, s); break;
    case 'frogger': drawFrogger(ctx, s); break;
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
    case 'flappy': return 'Level ' + flappyLevel(s);
    case 'dino': return 'Level ' + dinoLevel(s);
    case 'catcher': return 'Level ' + catcherLevel(s);
    case '2048': return 'Target 2048';
    case 'pong':
    case 'tictactoe':
    case 'memory':
    case 'breakout':
    case 'lights':
      return 'Level ' + s.level + ' of 3';
    default:
      return 'Level ' + s.level + ' · Endless';
  }
}

export function nextChallengeHint(s: Game): string | null {
  if (!canAdvance(s) || !('level' in s)) return null;
  const next = s.level + 1;
  switch (s.id) {
    case 'pong': return `Next: Level ${next} · Faster CPU paddle & sharper rallies`;
    case 'tictactoe': return `Next: Level ${next} · ${next === 3 ? 'Unbeatable minimax AI' : 'Stronger blocking AI'}`;
    case 'memory': return `Next: Level ${next} · ${next === 2 ? '10' : '12'} matching pairs`;
    case 'breakout': return `Next: Level ${next} · Armored multi-hit bricks`;
    case 'lights': return `Next: Level ${next} · ${next + 2}×${next + 2} light matrix`;
    case 'asteroids': return `Next: Sector ${next} · ${Math.min(9, 3 + next)} faster splitting rocks`;
    case 'frogger': return `Next: Level ${next} · Denser, faster traffic lanes`;
    case 'mines': {
      const spec = minesSpec(next);
      return `Next: ${spec.size}×${spec.size} board · ${spec.mineCount} hidden mines`;
    }
    case 'simon': return `Next: Round ${next} · ${2 + next}-step sequence, faster tempo`;
    case 'whack': return `Next: Wave ${next} · ${whackGoal(next)} bugs, quicker pop-ups${next >= 2 ? ' + bombs' : ''}`;
    case 'reaction': return `Next: Round ${next} · Smaller${next >= 2 ? ' moving' : ''} targets, tighter timer`;
    case 'cipher': return `Next: Level ${next} · ${next >= 3 ? 'Harder words' : 'Longer tech term'} · ${cipherMaxWrong(next)} max misses`;
    case 'connect4': return `Next: Level ${next} · Smarter threat-blocking AI`;
    default: return null;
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
    case 'flappy': return ['Gates / next lvl', s.gates + ' / ' + (5 - (s.gates % 5))];
    case 'dino': return ['Distance', Math.floor(s.distance) + 'm'];
    case 'asteroids': return ['Rocks / lives', s.rocks.length + ' / ' + s.lives];
    case 'catcher': return ['Streak / lives', '×' + Math.min(5, 1 + Math.floor(s.streak / 4)) + ' / ' + s.lives];
    case 'frogger': return ['Lives / row', s.lives + ' / ' + (7 - s.row)];
    case 'mines': return ['Flags / mines', s.flagged.filter(Boolean).length + ' / ' + s.mineCount];
    case 'simon': return ['Step', (s.phase === 'show' ? 'Watch' : s.inputIndex + ' / ' + s.sequence.length)];
    case 'whack': return ['Bugs / time', s.hits + '/' + s.goal + ' · ' + Math.ceil(s.timeLeft / 1000) + 's'];
    case 'reaction': return ['Hits / last', s.hits + '/' + s.goal + (s.lastMs ? ' · ' + s.lastMs + 'ms' : '')];
    case 'cipher': return ['Misses left', String(Math.max(0, s.maxWrong - s.wrong))];
    case 'connect4': return ['Turn', s.result ? 'Finished' : s.thinking > 0 ? 'CPU' : 'You'];
  }
}
