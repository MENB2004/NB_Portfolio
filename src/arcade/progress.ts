import type { GameId } from './catalog';
import type { Game } from './engine';

interface Progress { best: number; round: unknown }
const fallback = new Map<GameId, string>();
const key = (id: GameId) => 'nived.arcade.v1.' + id;

export interface ArcadeMeta {
  xp: number;
  plays: number;
  clears: number;
  streak: number;
  bestStreak: number;
  dailyStreak: number;
  lastDay: string;
}

const META_KEY = 'nived.arcade.meta.v1';
let metaFallback: string | null = null;

const emptyMeta = (): ArcadeMeta => ({
  xp: 0,
  plays: 0,
  clears: 0,
  streak: 0,
  bestStreak: 0,
  dailyStreak: 0,
  lastDay: '',
});

function todayStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayDiff(from: string, to: string): number {
  if (!from || !to) return 999;
  const a = Date.parse(from + 'T00:00:00Z');
  const b = Date.parse(to + 'T00:00:00Z');
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.round((b - a) / 86400000);
}

export function readProgress(id: GameId): Progress {
  let raw = fallback.get(id);
  try { raw ??= window.localStorage.getItem(key(id)) ?? undefined; } catch { /* Private browsing can disable storage. */ }
  if (raw && raw.length < 65536) {
    try {
      const record = JSON.parse(raw);
      if (record && Number.isSafeInteger(record.best) && record.best >= 0) return { best: record.best, round: record.round };
    } catch { /* An incomplete save starts a fresh round. */ }
  }
  return { best: 0, round: null };
}

export function saveProgress(round: Game, previousBest: number) {
  const best = Math.max(round.score, previousBest, readProgress(round.id).best);
  const raw = JSON.stringify({ best, round });
  try {
    window.localStorage.setItem(key(round.id), raw);
    fallback.delete(round.id);
  } catch { fallback.set(round.id, raw); }
  return best;
}

export function readArcadeMeta(): ArcadeMeta {
  let raw = metaFallback;
  try {
    raw ??= window.localStorage.getItem(META_KEY);
  } catch {
    // Ignore storage access errors.
  }
  if (!raw) return emptyMeta();
  try {
    const parsed = JSON.parse(raw) as Partial<ArcadeMeta>;
    return {
      xp: Number.isSafeInteger(parsed.xp) && (parsed.xp ?? 0) >= 0 ? parsed.xp! : 0,
      plays: Number.isSafeInteger(parsed.plays) && (parsed.plays ?? 0) >= 0 ? parsed.plays! : 0,
      clears: Number.isSafeInteger(parsed.clears) && (parsed.clears ?? 0) >= 0 ? parsed.clears! : 0,
      streak: Number.isSafeInteger(parsed.streak) && (parsed.streak ?? 0) >= 0 ? parsed.streak! : 0,
      bestStreak: Number.isSafeInteger(parsed.bestStreak) && (parsed.bestStreak ?? 0) >= 0 ? parsed.bestStreak! : 0,
      dailyStreak: Number.isSafeInteger(parsed.dailyStreak) && (parsed.dailyStreak ?? 0) >= 0 ? parsed.dailyStreak! : 0,
      lastDay: typeof parsed.lastDay === 'string' ? parsed.lastDay : '',
    };
  } catch {
    return emptyMeta();
  }
}

function writeArcadeMeta(meta: ArcadeMeta) {
  const raw = JSON.stringify(meta);
  metaFallback = raw;
  try {
    window.localStorage.setItem(META_KEY, raw);
  } catch {
    // Keep in memory fallback when storage is unavailable.
  }
}

export function recordRoundStart(): ArcadeMeta {
  const meta = readArcadeMeta();
  const today = todayStamp();
  if (meta.lastDay !== today) {
    meta.dailyStreak = dayDiff(meta.lastDay, today) === 1 ? meta.dailyStreak + 1 : 1;
    meta.lastDay = today;
  }
  meta.plays += 1;
  meta.xp += 5;
  writeArcadeMeta(meta);
  return meta;
}

export function recordRoundFinish(won: boolean, scoreGain: number, isNewBest: boolean): ArcadeMeta {
  const meta = readArcadeMeta();
  const bonus = Math.min(250, Math.max(0, Math.round(scoreGain / 12)));
  meta.xp += bonus + (won ? 40 : 10) + (isNewBest ? 35 : 0);
  if (won) {
    meta.clears += 1;
    meta.streak += 1;
    meta.bestStreak = Math.max(meta.bestStreak, meta.streak);
  } else {
    meta.streak = 0;
  }
  writeArcadeMeta(meta);
  return meta;
}

const RANKS = [
  { name: 'Rookie', min: 0 },
  { name: 'Scripter', min: 200 },
  { name: 'Builder', min: 550 },
  { name: 'Defender', min: 1100 },
  { name: 'Architect', min: 1900 },
  { name: 'Grandmaster', min: 3000 },
] as const;

export function getRankInfo(xp: number, earnedMilestones: number) {
  const totalXp = xp + earnedMilestones * 120;
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (totalXp >= RANKS[i].min) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1];
  const pct = next
    ? Math.min(100, Math.round(((totalXp - current.min) / (next.min - current.min)) * 100))
    : 100;
  return {
    title: current.name,
    totalXp,
    nextTitle: next?.name ?? null,
    nextXp: next?.min ?? null,
    pct,
  };
}
