import { integer, shuffled, type Round } from './catalog.ts';

export type Mark = '' | 'X' | 'O';
export interface TicTacToe extends Round {
  id: 'tictactoe';
  level: number;
  squares: Mark[];
  thinking: number;
}
export const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export function newTicTacToe(level = 1): TicTacToe {
  return { id: 'tictactoe', level, score: 0, result: '', squares: Array<Mark>(9).fill(''), thinking: 0 };
}

export function winLine(s: TicTacToe) {
  return lines.find(([a,b,c]) => s.squares[a] && s.squares[a] === s.squares[b] && s.squares[b] === s.squares[c]);
}

function mark(s: TicTacToe, index: number, symbol: Mark) {
  s.squares[index] = symbol;
  if (winLine(s)) {
    s.result = symbol === 'X' ? 'You win' : 'Computer wins';
    if (symbol === 'X') s.score += 100 * s.level + s.squares.filter(v => v === '').length * 10;
  } else if (s.squares.every(Boolean)) { s.result = 'Draw'; s.score += 25 * s.level; }
}

export function pickSquare(s: TicTacToe, i: number) {
  if (!integer(i, 0, 8) || s.squares[i] || s.thinking > 0 || s.result) return false;
  mark(s, i, 'X');
  if (!s.result) s.thinking = 400;
  return true;
}

// Evaluate the remaining legal moves from O's perspective. Earlier wins score higher.
function forecast(squares: Mark[], turn: 'X' | 'O'): number {
  const line = lines.find(([a,b,c]) => squares[a] && squares[a] === squares[b] && squares[b] === squares[c]);
  const empty = squares.flatMap((mark, i) => mark ? [] : [i]);
  if (line) return (squares[line[0]] === 'O' ? 1 : -1) * (1 + empty.length);
  if (!empty.length) return 0;
  const outcomes = empty.map(i => {
    const next = squares.slice();
    next[i] = turn;
    return forecast(next, turn === 'O' ? 'X' : 'O');
  });
  return turn === 'O' ? Math.max(...outcomes) : Math.min(...outcomes);
}

export function tickTicTacToe(s: TicTacToe, ms: number) {
  if (s.thinking <= 0) return false;
  s.thinking = Math.max(0, s.thinking - ms);
  if (s.thinking > 0) return false;
  const empty = s.squares.map((v, i) => v ? -1 : i).filter(i => i >= 0);
  const completes = (piece: Mark) => empty.find(i => lines.some(line => line.includes(i) && line.every(k => k === i || s.squares[k] === piece)));
  let choice: number | undefined;
  if (s.level === 3) {
    let best = -Infinity;
    for (const i of empty) {
      const next = s.squares.slice();
      next[i] = 'O';
      const outcome = forecast(next, 'X');
      if (outcome > best) { best = outcome; choice = i; }
    }
  } else if (s.level === 2) {
    choice = completes('O') ?? completes('X') ?? (empty.includes(4) ? 4 : shuffled(empty)[0]);
  } else {
    choice = completes('O') ?? shuffled(empty)[0];
  }
  if (choice !== undefined) mark(s, choice, 'O');
  return true;
}

export const symbols = ['★', '♥', '◆', '☾', '☀', '♫', '✿', '▲', '⚓', '♟', '✉', '♞'];
export const symbolNames = ['star', 'heart', 'diamond', 'moon', 'sun', 'music note', 'flower', 'triangle', 'anchor', 'pawn', 'envelope', 'knight'];
export interface Memory extends Round {
  id: 'memory';
  level: number;
  deck: number[];
  matched: number[];
  faceUp: number[];
  wait: number;
  moves: number;
}

const pairCount = (level: number) => 6 + level * 2;

export function newMemory(level = 1): Memory {
  const pairs = Array.from({ length: pairCount(level) }, (_, i) => i);
  return { id: 'memory', level, score: 0, result: '', deck: shuffled([...pairs,...pairs]), matched: [], faceUp: [], wait: 0, moves: 0 };
}

export function flipCard(s: Memory, index: number) {
  if (!integer(index, 0, s.deck.length - 1) || s.wait > 0 || s.result || s.matched.includes(s.deck[index]) || s.faceUp.includes(index)) return false;
  s.faceUp.push(index);
  if (s.faceUp.length === 2) {
    s.moves++;
    const [first, second] = s.faceUp;
    if (s.deck[first] === s.deck[second]) {
      s.matched.push(s.deck[first]); s.faceUp = []; s.score += 100;
      if (s.matched.length === s.deck.length / 2) {
        s.score += Math.max(0, s.matched.length * 3 - s.moves) * 10;
        s.result = 'All pairs matched';
      }
    } else s.wait = 850 - 100 * s.level;
  }
  return true;
}

export function tickMemory(s: Memory, ms: number) {
  if (s.wait <= 0) return false;
  s.wait = Math.max(0, s.wait - ms);
  if (s.wait > 0) return false;
  s.faceUp = [];
  return true;
}

export function validTicTacToe(s: TicTacToe) {
  return integer(s.level, 1, 3) && Array.isArray(s.squares) && s.squares.length === 9 && s.squares.every(v => v === '' || v === 'X' || v === 'O') && Number.isFinite(s.thinking);
}

export function validMemory(s: Memory) {
  const pairs = pairCount(s.level);
  return integer(s.level, 1, 3) && Array.isArray(s.deck) && s.deck.length === pairs * 2
    && symbols.slice(0, pairs).every((_, i) => s.deck.filter(v => v === i).length === 2)
    && Array.isArray(s.matched) && new Set(s.matched).size === s.matched.length && s.matched.every(v => integer(v, 0, pairs - 1))
    && Array.isArray(s.faceUp) && s.faceUp.length <= 2 && s.faceUp.every(v => integer(v, 0, s.deck.length - 1))
    && Number.isFinite(s.wait) && integer(s.moves, 0, Number.MAX_SAFE_INTEGER);
}
