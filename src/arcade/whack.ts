import { integer, type Round } from './catalog.ts';

export interface Whack extends Round {
  id: 'whack';
  level: number;
  active: number;
  kind: 'bug' | 'gold' | 'bomb';
  spawnTimer: number;
  timeLeft: number;
  hits: number;
  goal: number;
  streak: number;
  lives: number;
}

export const whackGoal = (level: number) => 6 + level * 2;
export const whackWindow = (level: number) => Math.max(460, 1280 - (level - 1) * 95);

export function newWhack(level = 1): Whack {
  return {
    id: 'whack',
    score: 0,
    result: '',
    level,
    active: Math.floor(Math.random() * 9),
    kind: 'bug',
    spawnTimer: whackWindow(level),
    timeLeft: Math.max(14000, 24000 - (level - 1) * 900),
    hits: 0,
    goal: whackGoal(level),
    streak: 0,
    lives: 3,
  };
}

export function validWhack(s: Whack): boolean {
  return (
    integer(s.level, 1, 999) &&
    integer(s.active, -1, 8) &&
    integer(s.hits, 0, 999) &&
    integer(s.goal, 1, 999) &&
    integer(s.streak, 0, 999) &&
    integer(s.lives, 0, 5)
  );
}

function nextTarget(s: Whack) {
  let idx = Math.floor(Math.random() * 9);
  if (idx === s.active) idx = (idx + 1 + Math.floor(Math.random() * 7)) % 9;
  const roll = Math.random();
  const bombChance = s.level >= 2 ? Math.min(0.32, 0.14 + (s.level - 2) * 0.04) : 0;
  s.kind = roll < bombChance ? 'bomb' : roll < bombChance + 0.18 ? 'gold' : 'bug';
  s.active = idx;
  s.spawnTimer = whackWindow(s.level) * (s.kind === 'gold' ? 0.78 : 1);
}

export function tickWhack(s: Whack, ms: number): boolean {
  if (s.result) return false;
  s.timeLeft = Math.max(0, s.timeLeft - ms);
  s.spawnTimer -= ms;
  let changed = false;
  if (s.timeLeft <= 0) {
    s.result = s.hits >= s.goal ? 'Wave cleared' : 'Time up';
    return true;
  }
  if (s.spawnTimer <= 0) {
    if (s.kind !== 'bomb' && s.active >= 0) {
      s.streak = 0;
    }
    nextTarget(s);
    changed = true;
  }
  return changed;
}

export function hitCell(s: Whack, i: number): 'none' | 'hit' | 'gold' | 'bomb' | 'clear' {
  if (s.result || !integer(i, 0, 8)) return 'none';
  if (i !== s.active) {
    s.streak = 0;
    return 'none';
  }
  if (s.kind === 'bomb') {
    s.lives -= 1;
    s.streak = 0;
    nextTarget(s);
    if (s.lives <= 0) s.result = 'Boom!';
    return 'bomb';
  }
  const isGold = s.kind === 'gold';
  s.streak += 1;
  s.hits += 1;
  const mult = Math.min(5, 1 + Math.floor(s.streak / 3));
  s.score += (isGold ? 35 : 15) * mult;
  if (s.hits >= s.goal) {
    s.score += Math.round(s.timeLeft / 100) + s.level * 25;
    s.result = 'Wave cleared';
    return 'clear';
  }
  nextTarget(s);
  return isGold ? 'gold' : 'hit';
}
