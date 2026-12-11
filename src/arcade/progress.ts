import type { GameId } from './catalog';
import type { Game } from './engine';

interface Progress { best: number; round: unknown }
const fallback = new Map<GameId, string>();
const key = (id: GameId) => 'nived.arcade.v1.' + id;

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
