export const games = {
  snake: { title: 'Snake', hint: 'Swipe or use the arrows to steer. Every four fruit adds a new gate layout.', milestone: 30 },
  tetris: { title: 'Tetris', hint: 'Move with ← →, rotate with ↑, drop slowly with ↓ or hard drop with Space.', milestone: 200 },
  pong: { title: 'Pong', hint: 'Drag your paddle or use ↑ ↓. Win five points to face the next opponent.', milestone: 100 },
  space: { title: 'Space Invaders', hint: 'Move with ← → or A/D. Hold Space or Fire to shoot. Later waves change formation and fire from two columns.', milestone: 150 },
  tictactoe: { title: 'Tic-Tac-Toe', hint: 'Play X against the computer. Win or draw to face a stronger opponent.', milestone: 100 },
  memory: { title: 'Memory Match', hint: 'Find matching pairs. Each cleared board adds two more pairs.', milestone: 400 },
  breakout: { title: 'Breakout', hint: 'Drag or use ← → to move the paddle. Press Space or Launch to serve. Clear three brick walls.', milestone: 250 },
  '2048': { title: '2048', hint: 'Swipe or use the arrows. Slide matching tiles together to reach 2048.', milestone: 1024 },
  lights: { title: 'Lights Out', hint: 'Switch off every light. Each press toggles that light and its neighbors above, below and to either side.', milestone: 150 },
} as const;

export type GameId = keyof typeof games;
export const gameIds: readonly GameId[] = ['snake', 'tetris', 'pong', 'space', 'tictactoe', 'memory', 'breakout', '2048', 'lights'];
export function isGameId(value: string): value is GameId {
  return Object.prototype.hasOwnProperty.call(games, value);
}

// Older saves predate numbered opponents and boards, so they begin at level one.
export function canAdvance(round: { id: GameId; level?: number; result: string }): boolean {
  if (!integer(round.level ?? 1, 1, 2)) return false;
  switch (round.id) {
    case 'pong': return round.result === 'You win';
    case 'tictactoe': return round.result === 'You win' || round.result === 'Draw';
    case 'memory': return round.result === 'All pairs matched';
    case 'breakout': return round.result === 'Wall cleared';
    case 'lights': return round.result === 'Lights out';
    default: return false;
  }
}

export type Direction = 'up' | 'right' | 'down' | 'left';
export type Control = Direction | 'action';
export interface Round {
  score: number;
  result: string;
}

export function integer(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

export function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
