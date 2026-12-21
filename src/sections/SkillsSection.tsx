import { useEffect, useMemo, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Braces,
  BrainCircuit,
  Layout,
  Network,
  Server,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import FadeIn from '../components/FadeIn';
import FloatingObject from '../components/FloatingObject';
import SkillBentoVisual from '../components/SkillBentoVisual';
import { projects, skillGroups, type Project } from '../data/portfolio';
import { useVoiceAssistant } from '../voice/VoiceAssistantProvider';

const domainIcons: Record<string, typeof Braces> = {
  programming: Braces,
  frontend: Layout,
  backend: Server,
  'ai-ml': BrainCircuit,
  cybersecurity: ShieldCheck,
  tools: Wrench,
};

const BENTO_SPAN: Record<string, string> = {
  programming: 'span-5',
  frontend: 'span-7',
  backend: 'span-7',
  'ai-ml': 'span-5',
  cybersecurity: 'span-6',
  tools: 'span-6',
};

// Conceptual skills linked only to projects whose verified implementation covers them.
const CONCEPT_PROJECTS: Record<string, string[]> = {
  python: ['vaakyasign'],
  javascript: ['pitchpulse', 'department-library'],
  html: ['brnweb', 'naam', 'department-library', 'malayalam-qa'],
  css: ['brnweb', 'naam', 'pitchpulse', 'department-library'],
  'node.js': ['pitchpulse', 'department-library'],
  'rest apis': ['naam', 'vaakyasign', 'department-library', 'pitchpulse'],
  sqlalchemy: ['naam'],
  'computer vision': ['vaakyasign'],
  'deep learning': ['vaakyasign', 'malayalam-qa'],
  'cnn / lstm': ['vaakyasign'],
  'machine learning': ['vaakyasign', 'malayalam-qa', 'pitchpulse'],
  'password security': ['password'],
  'entropy analysis': ['password'],
  'mutation vulnerability assessment': ['password'],
  'vulnerability assessment': ['password', 'department-library', 'bus-management'],
  'security concepts': ['password', 'department-library', 'bus-management'],
  git: ['brnweb', 'vaakyasign', 'password', 'bus-management', 'naam'],
  github: ['brnweb', 'vaakyasign', 'password', 'bus-management', 'naam'],
};

interface SkillMatch {
  project: Project;
  kind: 'stack' | 'concept';
}

function getMatchesForSkill(skillName: string): SkillMatch[] {
  const key = skillName.trim().toLowerCase();
  const seen = new Set<string>();
  const matches: SkillMatch[] = [];

  for (const project of projects) {
    const direct = project.stack.some(tech => {
      const normalized = tech.trim().toLowerCase();
      return normalized === key || (key === 'expo' && normalized.startsWith('expo'));
    });
    if (direct) {
      seen.add(project.id);
      matches.push({ project, kind: 'stack' });
    }
  }

  for (const id of CONCEPT_PROJECTS[key] ?? []) {
    if (seen.has(id)) continue;
    const project = projects.find(p => p.id === id);
    if (project) {
      seen.add(id);
      matches.push({ project, kind: 'concept' });
    }
  }

  return matches;
}

function handleCardSpotlight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

export default function SkillsSection({ onOpenProject }: { onOpenProject: (project: Project) => void }) {
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const skillIndex = useMemo(() => {
    const map = new Map<string, SkillMatch[]>();
    for (const group of skillGroups) {
      for (const skill of group.skills) {
        map.set(skill.name, getMatchesForSkill(skill.name));
      }
    }
    return map;
  }, []);

  const activeMatches = activeSkill ? skillIndex.get(activeSkill) ?? [] : [];
  const activeGroup = activeSkill
    ? skillGroups.find(group => group.skills.some(s => s.name === activeSkill)) ?? null
    : null;

  useEffect(() => {
    if (!activeSkill) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveSkill(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSkill]);

  const { notifySkillSelect } = useVoiceAssistant();
  const toggleSkill = (name: string) => {
    setActiveSkill(prev => {
      const next = prev === name ? null : name;
      if (next) {
        const count = projects.filter(p =>
          p.stack.some(s => s.toLowerCase() === next.toLowerCase() || s.toLowerCase().includes(next.toLowerCase())),
        ).length;
        notifySkillSelect(next, count);
      }
      return next;
    });
  };

  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="skills-section section-space"
      data-chapter="02"
    >
      <div className="frame">
        <div className="skills-header">
          <FloatingObject asset="brick" />
          <FadeIn>
            <p className="chapter-eyebrow">
              <Network size={13} aria-hidden="true" />
              <span>Chapter 02 · Interactive stack</span>
            </p>
            <h2 id="skills-title" className="display-heading hero-heading">
              Curiosity Became Code
            </h2>
          </FadeIn>
          <FadeIn delay={0.08} y={16}>
            <p className="skills-lead">
              Click any tool below to reverse-lookup the exact builds where I used it—no dead badges, just real code.
            </p>
          </FadeIn>
        </div>

        <div className="bento-toolbar">
          <p className="bento-status" aria-live="polite">
            {activeSkill ? (
              <>
                Filtering by <strong>{activeSkill}</strong>
                <span> · {activeMatches.length} {activeMatches.length === 1 ? 'project' : 'projects'}</span>
              </>
            ) : (
              <>Select any skill chip to inspect matching builds from Chapter 03.</>
            )}
          </p>
          {activeSkill && (
            <button type="button" className="bento-clear-btn" onClick={() => setActiveSkill(null)}>
              <X size={14} aria-hidden="true" /> Clear filter
            </button>
          )}
        </div>

        <div className="bento-grid">
          {skillGroups.map((group, idx) => {
            const Icon = domainIcons[group.id] ?? Braces;
            const containsActive = activeSkill ? group.skills.some(s => s.name === activeSkill) : false;
            const dimmed = Boolean(activeSkill) && !containsActive;

            return (
              <motion.article
                key={group.id}
                className={`bento-card ${BENTO_SPAN[group.id] ?? 'span-6'}`}
                data-focused={containsActive || undefined}
                data-dim={dimmed || undefined}
                onPointerMove={handleCardSpotlight}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : idx * 0.05, ease: 'easeOut' }}
              >
                <div className="bento-head">
                  <div className="bento-title-group">
                    <span className="bento-icon" aria-hidden="true">
                      <Icon size={17} />
                    </span>
                    <div>
                      <span className="bento-stage">{group.stage} · {group.role}</span>
                      <h3>{group.name}</h3>
                    </div>
                  </div>
                  <span className="bento-count">{group.skills.length}</span>
                </div>

                <SkillBentoVisual id={group.id} />

                <p className="bento-summary">{group.summary}</p>

                <div className="bento-skills" role="group" aria-label={`${group.name} skills`}>
                  {group.skills.map(skill => {
                    const count = skillIndex.get(skill.name)?.length ?? 0;
                    const isSelected = activeSkill === skill.name;
                    return (
                      <button
                        key={skill.name}
                        type="button"
                        className="bento-skill-btn"
                        aria-pressed={isSelected}
                        data-has-projects={count > 0 || undefined}
                        onClick={() => toggleSkill(skill.name)}
                      >
                        <span>{skill.name}</span>
                        {skill.proficiency && <small className="bento-prof">{skill.proficiency}</small>}
                        {count > 0 && <em aria-label={`${count} matching projects`}>{count}</em>}
                      </button>
                    );
                  })}
                </div>
              </motion.article>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeSkill && (
            <motion.div
              key={activeSkill}
              className="bento-lookup-tray"
              role="region"
              aria-live="polite"
              aria-label={`Projects using ${activeSkill}`}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: 8 }}
              transition={{ duration: reduced ? 0 : 0.24, ease: 'easeOut' }}
            >
              <div className="bento-lookup-head">
                <div>
                  <p className="small-label">
                    Reverse lookup{activeGroup ? ` · ${activeGroup.name}` : ''}
                  </p>
                  <h3>
                    Where <span>{activeSkill}</span> shows up
                  </h3>
                  {activeGroup?.curiosityNote && (
                    <p className="bento-lookup-quote">&ldquo;{activeGroup.curiosityNote}&rdquo;</p>
                  )}
                </div>
                <button type="button" className="bento-clear-btn" onClick={() => setActiveSkill(null)}>
                  <X size={14} aria-hidden="true" /> Close
                </button>
              </div>

              {activeMatches.length > 0 ? (
                <div className="bento-lookup-grid">
                  {activeMatches.map(({ project, kind }) => {
                    const thumb = project.sourcePreview ? project.detailImage : project.image;
                    const title = project.displayTitle ?? project.name;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        className="bento-match-card"
                        aria-haspopup="dialog"
                        data-cursor="Study"
                        onClick={() => onOpenProject(project)}
                      >
                        <img
                          src={thumb.src}
                          width={thumb.width}
                          height={thumb.height}
                          alt=""
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="bento-match-body">
                          <span className="bento-match-badge">
                            {kind === 'stack' ? 'Direct stack match' : 'Applied concept'}
                          </span>
                          <strong>{title}</strong>
                          <small>{project.category}</small>
                          <div className="bento-match-tags">
                            {project.stack.slice(0, 4).map(tech => (
                              <span
                                key={tech}
                                data-hit={
                                  tech.toLowerCase() === activeSkill.toLowerCase() ||
                                  (activeSkill.toLowerCase() === 'expo' && tech.toLowerCase().startsWith('expo'))
                                    ? 'true'
                                    : undefined
                                }
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                        <ArrowUpRight size={16} aria-hidden="true" className="bento-match-arrow" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="bento-empty">
                  Explored through engineering coursework, labs, and private experiments—no public repository published for <strong>{activeSkill}</strong> yet.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
