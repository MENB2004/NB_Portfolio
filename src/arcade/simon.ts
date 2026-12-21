import { integer, type Round } from './catalog.ts';

export interface Simon extends Round {
  id: 'simon';
  level: number;
  sequence: number[];
  inputIndex: number;
  phase: 'show' | 'input';
  showIndex: number;
  timer: number;
  lit: number;
  gap: boolean;
}

function makeSequence(len: number): number[] {
  const seq: number[] = [];
  for (let i = 0; i < len; i++) seq.push(Math.floor(Math.random() * 4));
  return seq;
}

export function newSimon(level = 1): Simon {
  return {
    id: 'simon',
    score: 0,
    result: '',
    level,
    sequence: makeSequence(2 + level),
    inputIndex: 0,
    phase: 'show',
    showIndex: 0,
    timer: 500,
    lit: -1,
    gap: true,
  };
}

export function validSimon(s: Simon): boolean {
  return (
    integer(s.level, 1, 999) &&
    Array.isArray(s.sequence) &&
    s.sequence.length >= 1 &&
    s.sequence.every(v => integer(v, 0, 3)) &&
    integer(s.inputIndex, 0, s.sequence.length) &&
    (s.phase === 'show' || s.phase === 'input') &&
    integer(s.lit, -1, 3)
  );
}

export const simonTempo = (level: number) => Math.max(190, 480 - (level - 1) * 32);

export function tickSimon(s: Simon, ms: number): { changed: boolean; tone: number | null } {
  if (s.result) return { changed: false, tone: null };
  s.timer -= ms;
  if (s.timer > 0) return { changed: false, tone: null };

  const tempo = simonTempo(s.level);
  if (s.phase === 'show') {
    if (s.gap) {
      if (s.showIndex >= s.sequence.length) {
        s.phase = 'input';
        s.lit = -1;
        s.timer = 0;
        return { changed: true, tone: null };
      }
      const pad = s.sequence[s.showIndex];
      s.lit = pad;
      s.gap = false;
      s.timer = tempo;
      return { changed: true, tone: pad };
    } else {
      s.lit = -1;
      s.gap = true;
      s.showIndex += 1;
      s.timer = Math.max(110, Math.round(tempo * 0.42));
      return { changed: true, tone: null };
    }
  }

  if (s.lit !== -1) {
    s.lit = -1;
    return { changed: true, tone: null };
  }
  return { changed: false, tone: null };
}

export function pressSimon(s: Simon, pad: number): 'none' | 'ok' | 'wrong' | 'clear' {
  if (s.result || s.phase !== 'input' || !integer(pad, 0, 3)) return 'none';
  s.lit = pad;
  s.timer = 180;
  if (s.sequence[s.inputIndex] !== pad) {
    s.result = 'Wrong note';
    return 'wrong';
  }
  s.inputIndex += 1;
  s.score += 15 + s.level * 5;
  if (s.inputIndex >= s.sequence.length) {
    s.score += 40 + s.level * 20;
    s.result = 'Sequence cleared';
    return 'clear';
  }
  return 'ok';
}
