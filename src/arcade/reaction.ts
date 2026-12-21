import { integer, type Round } from './catalog.ts';

export interface Reaction extends Round {
  id: 'reaction';
  level: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hits: number;
  goal: number;
  windowMs: number;
  elapsed: number;
  lastMs: number | null;
  totalMs: number;
  streak: number;
  lives: number;
}

export const reactionGoal = (level: number) => 5 + level;
export const reactionWindow = (level: number) => Math.max(700, 1850 - (level - 1) * 140);

function placeTarget(s: Reaction) {
  s.radius = Math.max(11, 20 - (s.level - 1) * 1.2);
  s.x = 18 + Math.random() * 64;
  s.y = 18 + Math.random() * 64;
  if (s.level >= 2) {
    const spd = Math.min(28, 7 + (s.level - 2) * 3.5);
    const a = Math.random() * Math.PI * 2;
    s.vx = Math.cos(a) * spd;
    s.vy = Math.sin(a) * spd;
  } else {
    s.vx = 0;
    s.vy = 0;
  }
  s.elapsed = 0;
  s.windowMs = reactionWindow(s.level);
}

export function newReaction(level = 1): Reaction {
  const s: Reaction = {
    id: 'reaction',
    score: 0,
    result: '',
    level,
    x: 50,
    y: 50,
    vx: 0,
    vy: 0,
    radius: 18,
    hits: 0,
    goal: reactionGoal(level),
    windowMs: reactionWindow(level),
    elapsed: 0,
    lastMs: null,
    totalMs: 0,
    streak: 0,
    lives: 3,
  };
  placeTarget(s);
  return s;
}

export function validReaction(s: Reaction): boolean {
  return (
    integer(s.level, 1, 999) &&
    integer(s.hits, 0, 999) &&
    integer(s.goal, 1, 999) &&
    integer(s.lives, 0, 5) &&
    typeof s.x === 'number' &&
    typeof s.y === 'number'
  );
}

export function tickReaction(s: Reaction, ms: number): boolean {
  if (s.result) return false;
  s.elapsed += ms;
  const dt = ms / 1000;
  if (s.vx || s.vy) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 12 || s.x > 88) {
      s.vx *= -1;
      s.x = Math.max(12, Math.min(88, s.x));
    }
    if (s.y < 14 || s.y > 86) {
      s.vy *= -1;
      s.y = Math.max(14, Math.min(86, s.y));
    }
  }
  if (s.elapsed >= s.windowMs) {
    s.lives -= 1;
    s.streak = 0;
    if (s.lives <= 0) {
      s.result = 'Game over';
      return true;
    }
    placeTarget(s);
    return true;
  }
  return Boolean(s.vx || s.vy);
}

export function clickReactionTarget(s: Reaction): 'none' | 'hit' | 'clear' {
  if (s.result) return 'none';
  const react = Math.max(60, Math.round(s.elapsed));
  s.lastMs = react;
  s.totalMs += react;
  s.hits += 1;
  s.streak += 1;
  const speedBonus = Math.max(5, Math.round((s.windowMs - s.elapsed) / 18));
  s.score += speedBonus + s.streak * 5 + s.level * 10;
  if (s.hits >= s.goal) {
    s.score += 50 + s.level * 20;
    s.result = 'Round cleared';
    return 'clear';
  }
  placeTarget(s);
  return 'hit';
}

export function missReaction(s: Reaction): 'miss' | 'over' {
  if (s.result) return 'over';
  s.lives -= 1;
  s.streak = 0;
  if (s.lives <= 0) {
    s.result = 'Game over';
    return 'over';
  }
  placeTarget(s);
  return 'miss';
}
