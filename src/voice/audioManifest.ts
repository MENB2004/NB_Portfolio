// Centralized manifest & auto-discovery for Nived's authentic human-recorded voice clips.
// Zero fake or AI-generated placeholder audio is bundled.
// Drop real .mp3, .m4a, .ogg, or .wav files into /public/audio/... and Vite picks them up automatically.

import type { ExplanationLevel, SectionId } from './types';

// Auto-discover any real recordings placed inside /public/audio/ at build time (zero 404 console spam).
const discoveredPaths = Object.keys(
  import.meta.glob('/public/audio/**/*.{mp3,m4a,ogg,wav}', { query: '?url' }),
);

const FORMAT_PRIORITY = ['mp3', 'm4a', 'ogg', 'wav'] as const;

const availableClipMap = new Map<string, string>();
for (const rawPath of discoveredPaths) {
  const rel = rawPath.slice('/public/audio/'.length);
  const dot = rel.lastIndexOf('.');
  if (dot <= 0) continue;
  const clipId = rel.slice(0, dot).toLowerCase();
  const ext = rel.slice(dot + 1).toLowerCase();
  const existing = availableClipMap.get(clipId);
  if (!existing) {
    availableClipMap.set(clipId, `/audio/${rel}`);
    continue;
  }
  const existingExt = existing.slice(existing.lastIndexOf('.') + 1).toLowerCase();
  const curRank = FORMAT_PRIORITY.indexOf(ext as (typeof FORMAT_PRIORITY)[number]);
  const oldRank = FORMAT_PRIORITY.indexOf(existingExt as (typeof FORMAT_PRIORITY)[number]);
  if (curRank !== -1 && (oldRank === -1 || curRank < oldRank)) {
    availableClipMap.set(clipId, `/audio/${rel}`);
  }
}

/** Resolves a logical clip ID (e.g. "welcome/intro") to a verified URL, or null if not yet recorded. */
export function resolveClipUrl(clipId: string): string | null {
  return availableClipMap.get(clipId.toLowerCase()) ?? null;
}

export function getRecordedClipCount(): number {
  return availableClipMap.size;
}

/** Maps a portfolio section ID to its /public/audio/<folder>/ directory name. */
const SECTION_FOLDER: Record<SectionId, string> = {
  home: 'home',
  about: 'about',
  skills: 'skills',
  experience: 'experience',
  education: 'education',
  'beyond-code': 'beyond',
  projects: 'projects',
  github: 'github',
  security: 'security',
  games: 'terminal',
  contact: 'contact',
};

export function sectionClipId(sectionId: SectionId, level: ExplanationLevel, isReturn: boolean): string {
  const folder = SECTION_FOLDER[sectionId];
  return isReturn ? `${folder}/return` : `${folder}/${level}`;
}

export function projectClipId(projectId: string, level: ExplanationLevel): string {
  return `projects/${projectId.toLowerCase()}/${level}`;
}

export function nameSlug(rawName: string): string {
  return rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds the modular clip sequence for a personalized greeting.
 * Uses optional pre-recorded name audio (e.g. audio/names/alex.mp3) if available,
 * seamlessly followed by the recorded human greeting — NEVER switching to robotic TTS.
 */
export function buildGreetingClipIds(visitorName: string | null): string[] {
  const hr = new Date().getHours();
  const timeSlot = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';
  const greetingCandidates = [`welcome/greeting-${timeSlot}`, 'welcome/greeting-generic'];
  const greetingClip = greetingCandidates.find(id => resolveClipUrl(id)) ?? greetingCandidates[0];

  if (visitorName) {
    const slug = nameSlug(visitorName);
    if (slug && resolveClipUrl(`names/${slug}`)) {
      return [`names/${slug}`, greetingClip];
    }
  }
  return [greetingClip];
}
