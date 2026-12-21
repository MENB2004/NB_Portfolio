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
  flappy: { title: 'Flappy Cyber', hint: 'Tap, click, or press Space / ↑ to stay airborne. Every 5 gates narrows the gap and moves pillars faster.', milestone: 60 },
  dino: { title: 'Cyber Dash', hint: 'Jump with ↑ / Space and duck with ↓ under high drones. Speed ramps up every 120m.', milestone: 250 },
  asteroids: { title: 'Astro Drift', hint: 'Rotate with ← →, thrust with ↑, fire with Space. Clearing a sector launches faster asteroid waves.', milestone: 350 },
  catcher: { title: 'Star Catch', hint: 'Drag or use ← → to catch stars and gems while dodging pink meteors. Streaks multiply your points up to ×5.', milestone: 200 },
  frogger: { title: 'Packet Hop', hint: 'Use arrow keys to hop across moving cyber lanes to the green top node. Every level speeds up traffic.', milestone: 200 },
  mines: { title: 'Mine Grid', hint: 'First click is always safe. Toggle Flag mode (or right-click) to mark mines. Cleared boards expand up to 10×10.', milestone: 250 },
  simon: { title: 'Simon Pulse', hint: 'Watch and listen to the glowing sequence, then repeat it. Every round adds a step and speeds up the tempo.', milestone: 180 },
  whack: { title: 'Bug Smash', hint: 'Smash glowing bugs before time runs out. Gold bugs pay extra, streaks multiply, and bombs cost a life from Level 2.', milestone: 260 },
  reaction: { title: 'Reflex Dash', hint: 'Click or tap targets before the ring expires. Targets shrink and start moving from Level 2.', milestone: 300 },
  cipher: { title: 'Cipher Guess', hint: 'Type letters or tap the keyboard to crack tech & security terms. Higher levels mean longer terms and fewer tries.', milestone: 220 },
  connect4: { title: 'Connect Four', hint: 'Drop discs into columns 1–7 to align four in a row. Each win sharpens the AI opponent.', milestone: 140 },
} as const;

export type GameId = keyof typeof games;
export const gameIds: readonly GameId[] = [
  'snake', 'tetris', 'pong', 'space', 'tictactoe', 'memory', 'breakout', '2048', 'lights',
  'flappy', 'dino', 'asteroids', 'catcher', 'frogger', 'mines', 'simon', 'whack', 'reaction', 'cipher', 'connect4',
];
export function isGameId(value: string): value is GameId {
  return Object.prototype.hasOwnProperty.call(games, value);
}

// Legacy 3-tier games stay capped at level 3 for backwards compatibility with saved rounds.
// New arcade cabinets escalate endlessly as you clear each level.
export function canAdvance(round: { id: GameId; level?: number; result: string }): boolean {
  const lvl = round.level ?? 1;
  switch (round.id) {
    case 'pong': return integer(lvl, 1, 2) && round.result === 'You win';
    case 'tictactoe': return integer(lvl, 1, 2) && (round.result === 'You win' || round.result === 'Draw');
    case 'memory': return integer(lvl, 1, 2) && round.result === 'All pairs matched';
    case 'breakout': return integer(lvl, 1, 2) && round.result === 'Wall cleared';
    case 'lights': return integer(lvl, 1, 2) && round.result === 'Lights out';
    case 'asteroids': return integer(lvl, 1, 998) && round.result === 'Sector cleared';
    case 'frogger': return integer(lvl, 1, 998) && round.result === 'Node reached';
    case 'mines': return integer(lvl, 1, 998) && round.result === 'Field cleared';
    case 'simon': return integer(lvl, 1, 998) && round.result === 'Sequence cleared';
    case 'whack': return integer(lvl, 1, 998) && round.result === 'Wave cleared';
    case 'reaction': return integer(lvl, 1, 998) && round.result === 'Round cleared';
    case 'cipher': return integer(lvl, 1, 998) && round.result === 'Cipher cracked';
    case 'connect4': return integer(lvl, 1, 998) && (round.result === 'You win' || round.result === 'Draw');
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
