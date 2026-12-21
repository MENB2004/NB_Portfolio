import { integer, type Round } from './catalog.ts';

export interface Cipher extends Round {
  id: 'cipher';
  level: number;
  word: string;
  clue: string;
  guessed: string[];
  wrong: number;
  maxWrong: number;
}

const BANK: ReadonlyArray<{ word: string; clue: string; tier: 1 | 2 | 3 }> = [
  { word: 'PYTHON', clue: 'High-level scripting & AI language', tier: 1 },
  { word: 'DOCKER', clue: 'Container runtime platform', tier: 1 },
  { word: 'GITHUB', clue: 'Git hosting & collaboration', tier: 1 },
  { word: 'CIPHER', clue: 'Algorithm to encrypt plaintext', tier: 1 },
  { word: 'SOCKET', clue: 'Network communication endpoint', tier: 1 },
  { word: 'KERNEL', clue: 'Core layer of an OS', tier: 1 },
  { word: 'FASTAPI', clue: 'Modern async Python API framework', tier: 2 },
  { word: 'ENTROPY', clue: 'Randomness measure for passwords', tier: 2 },
  { word: 'SANDBOX', clue: 'Isolated safe execution zone', tier: 2 },
  { word: 'FIREWALL', clue: 'Filters incoming & outgoing traffic', tier: 2 },
  { word: 'POSTGRES', clue: 'Open-source relational database', tier: 2 },
  { word: 'ENDPOINT', clue: 'Reachable REST API route', tier: 2 },
  { word: 'ENCRYPTION', clue: 'Protects data with secret keys', tier: 3 },
  { word: 'TYPESCRIPT', clue: 'Statically typed JavaScript', tier: 3 },
  { word: 'AUTHENTICATION', clue: 'Verifying who a user is', tier: 3 },
  { word: 'VULNERABILITY', clue: 'Weakness exploitable in code', tier: 3 },
  { word: 'CRYPTOGRAPHY', clue: 'Science of secure communication', tier: 3 },
  { word: 'OBSERVABILITY', clue: 'Logs, metrics and traces', tier: 3 },
];

export const cipherMaxWrong = (level: number) => Math.max(4, 7 - Math.floor((level - 1) / 2));

export function newCipher(level = 1): Cipher {
  const tier = level <= 2 ? 1 : level <= 5 ? 2 : 3;
  const pool = BANK.filter(entry => entry.tier === tier);
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? BANK[0];
  return {
    id: 'cipher',
    score: 0,
    result: '',
    level,
    word: pick.word,
    clue: pick.clue,
    guessed: [],
    wrong: 0,
    maxWrong: cipherMaxWrong(level),
  };
}

export function validCipher(s: Cipher): boolean {
  return (
    integer(s.level, 1, 999) &&
    typeof s.word === 'string' &&
    s.word.length >= 3 &&
    typeof s.clue === 'string' &&
    Array.isArray(s.guessed) &&
    integer(s.wrong, 0, 12) &&
    integer(s.maxWrong, 3, 12)
  );
}

export function guessLetter(s: Cipher, raw: string): 'none' | 'hit' | 'miss' | 'clear' | 'over' {
  if (s.result) return 'none';
  const letter = raw.toUpperCase();
  if (!/^[A-Z]$/.test(letter) || s.guessed.includes(letter)) return 'none';
  s.guessed.push(letter);

  if (s.word.includes(letter)) {
    const occurrences = [...s.word].filter(ch => ch === letter).length;
    s.score += occurrences * (12 + s.level * 3);
    const solved = [...s.word].every(ch => s.guessed.includes(ch));
    if (solved) {
      s.score += (s.maxWrong - s.wrong) * 20 + 45 + s.level * 15;
      s.result = 'Cipher cracked';
      return 'clear';
    }
    return 'hit';
  }

  s.wrong += 1;
  if (s.wrong >= s.maxWrong) {
    s.result = 'Out of tries';
    return 'over';
  }
  return 'miss';
}
