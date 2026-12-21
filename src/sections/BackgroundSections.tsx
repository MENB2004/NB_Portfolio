import { useState, type CSSProperties, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  BookOpen,
  Box,
  Briefcase,
  Calendar,
  Compass,
  Cpu,
  Download,
  FileText,
  Film,
  Gamepad2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import FadeIn from '../components/FadeIn';
import { education, experience, interests, profile, workshops, type Experience } from '../data/portfolio';

const EXP_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'experience', label: 'Internships & Training' },
  { id: 'achievement', label: 'Achievements' },
  { id: 'certification', label: 'Certifications' },
] as const;

function iconForExperience(item: Experience) {
  if (item.category === 'achievement') return Award;
  if (item.category === 'certification') return BadgeCheck;
  if (item.title.toLowerCase().includes('cyber')) return ShieldCheck;
  return Briefcase;
}

function handleSpotlight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

export function ExperienceSection() {
  const [filter, setFilter] = useState<(typeof EXP_FILTERS)[number]['id']>('all');
  const reduced = useReducedMotion();

  const items = filter === 'all' ? experience : experience.filter(item => item.category === filter);

  return (
    <section id="experience" aria-labelledby="experience-title" className="background-section section-space">
      <div className="frame">
        <div className="exp-header">
          <FadeIn>
            <p className="chapter-eyebrow exp-eyebrow">
              <Briefcase size={13} aria-hidden="true" />
              <span>Track record &amp; milestones</span>
            </p>
            <h2 id="experience-title" className="display-heading hero-heading exp-title">
              Experience
            </h2>
            <p className="body-copy exp-lead">
              Internships, hands-on security training, conference presentations, and technical workshops grounded in practical work.
            </p>
          </FadeIn>

          <div className="exp-actions">
            {profile.resumePdf && (
              <>
                <a className="dossier-secondary-btn" href={profile.resumePdf} target="_blank" rel="noreferrer">
                  <FileText size={15} aria-hidden="true" /> View résumé <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a className="exp-dl-link" href={profile.resumePdf} download="Nived_B_Resume.pdf">
                  <Download size={15} aria-hidden="true" /> Download PDF
                </a>
              </>
            )}
          </div>
        </div>

        <div className="exp-filter-bar" role="group" aria-label="Filter experience entries">
          {EXP_FILTERS.map(tab => {
            const count = tab.id === 'all'
              ? experience.length
              : experience.filter(item => item.category === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                className="exp-filter-btn"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
              >
                <span>{tab.label}</span>
                <em>{count}</em>
              </button>
            );
          })}
        </div>

        <ol className="exp-timeline">
          <AnimatePresence mode="popLayout">
            {items.map((item, idx) => {
              const Icon = iconForExperience(item);
              return (
                <motion.li
                  key={item.title}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: reduced ? 0 : 0.28, delay: reduced ? 0 : idx * 0.04, ease: 'easeOut' }}
                  className="exp-timeline-item"
                >
                  <span className={`exp-node exp-node-${item.category}`} aria-hidden="true">
                    <Icon size={16} />
                  </span>

                  <article className="exp-card" onPointerMove={handleSpotlight}>
                    <div className="exp-card-top">
                      <div className="exp-badges">
                        <span className={`exp-kind exp-kind-${item.category}`}>{item.kind}</span>
                        {item.organization && <span className="exp-org">{item.organization}</span>}
                      </div>
                      {item.date && (
                        <span className="exp-date">
                          <Calendar size={12} aria-hidden="true" />
                          {item.date}
                        </span>
                      )}
                    </div>

                    <h3>{item.title}</h3>
                    {item.description && <p className="exp-desc">{item.description}</p>}

                    {item.highlights && item.highlights.length > 0 && (
                      <ul className="exp-highlights" aria-label="Focus areas">
                        {item.highlights.map(tag => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>

        {workshops.length > 0 && (
          <div className="workshops-block">
            <div className="workshops-head">
              <p className="small-label">
                <Sparkles size={13} aria-hidden="true" /> Workshops &amp; technical sessions
              </p>
              <span className="workshops-count">{workshops.length} completed</span>
            </div>
            <div className="workshops-grid">
              {workshops.map((ws, i) => (
                <FadeIn key={ws.title + ws.date} delay={i * 0.04} y={10}>
                  <article className="workshop-card" onPointerMove={handleSpotlight}>
                    <span className="workshop-date">{ws.date}</span>
                    <h3>{ws.title}</h3>
                    <p>{ws.organization}</p>
                  </article>
                </FadeIn>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function EducationSection() {
  return (
    <section id="education" aria-labelledby="education-title" className="edu-section section-space">
      <div className="frame">
        <div className="edu-header">
          <FadeIn>
            <p className="chapter-eyebrow edu-eyebrow">
              <GraduationCap size={14} aria-hidden="true" />
              <span>Academic background</span>
            </p>
            <h2 id="education-title" className="display-heading hero-heading edu-title">
              Education
            </h2>
          </FadeIn>
          {profile.linkedin && (
            <a className="inline-link" href={profile.linkedin} target="_blank" rel="noreferrer">
              Education on LinkedIn <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="edu-grid">
          {education.map((item, i) => (
            <FadeIn key={item.qualification + item.institution} delay={i * 0.06} y={14} className="edu-card-wrap">
              <article
                className={`edu-card${item.expectedGraduation ? ' is-current' : ''}`}
                onPointerMove={handleSpotlight}
              >
                <div className="edu-card-top">
                  <span className="edu-degree-pill">{item.qualification}</span>
                  <span className={`edu-status${item.expectedGraduation ? ' is-active' : ''}`}>
                    {item.expectedGraduation && <i aria-hidden="true" />}
                    {[item.startYear, item.graduationYear].filter(Boolean).join('–')}
                    {item.expectedGraduation ? ' · Expected' : ' · Completed'}
                  </span>
                </div>

                <h3>{[item.qualification, item.course].filter(Boolean).join(' in ')}</h3>
                <p className="edu-institution">{item.institution}</p>
                {item.department && <p className="edu-dept">{item.department}</p>}

                {item.relevantCoursework && item.relevantCoursework.length > 0 && (
                  <div className="edu-meta-block">
                    <p className="small-label">Relevant coursework</p>
                    <ul className="tags edu-tags" aria-label="Relevant coursework">
                      {item.relevantCoursework.map(course => (
                        <li key={course}>{course}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.certifications && item.certifications.length > 0 && (
                  <p className="edu-certs">
                    <BadgeCheck size={15} aria-hidden="true" />
                    <span><strong>Certifications:</strong> {item.certifications.join(', ')}</span>
                  </p>
                )}
              </article>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

const BEYOND_META = [
  {
    idx: '01',
    accent: '#82e5ff',
    glow: 'rgba(130, 229, 255, 0.14)',
    tag: 'Curiosity',
    takeaway: 'Keeps my stack choices grounded in how real ecosystems evolve.',
    span: 'beyond-span-7',
  },
  {
    idx: '02',
    accent: '#9bf4b1',
    glow: 'rgba(155, 244, 177, 0.15)',
    tag: 'Real-time Systems',
    takeaway: 'Sharpens my feel for game loops, feedback, and responsive UIs.',
    span: 'beyond-span-5',
    link: { label: 'Play the arcade', href: '#games' },
  },
  {
    idx: '03',
    accent: '#f29cd6',
    glow: 'rgba(242, 156, 214, 0.14)',
    tag: 'Visual Craft',
    takeaway: 'Influences pacing, lighting, and expressive character motion.',
    span: 'beyond-span-4',
  },
  {
    idx: '04',
    accent: '#c6adff',
    glow: 'rgba(198, 173, 255, 0.15)',
    tag: 'Interactive 3D',
    takeaway: 'Feeds directly into canvas shaders, spatial UI, and the living portrait.',
    span: 'beyond-span-4',
  },
  {
    idx: '05',
    accent: '#ffd27f',
    glow: 'rgba(255, 210, 127, 0.14)',
    tag: 'Hands-on',
    takeaway: 'Every new concept clicks fastest when shipped as a small prototype.',
    span: 'beyond-span-4',
  },
] as const;

const icons = [Compass, Gamepad2, Film, Box, BookOpen];
export function BeyondSection() {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  return (
    <section id="beyond-code" aria-labelledby="beyond-title" className="beyond-section section-space">
      <div className="frame">
        <div className="beyond-header">
          <FadeIn>
            <p className="chapter-eyebrow">
              <Compass size={13} aria-hidden="true" />
              <span>Off the keyboard · Human side</span>
            </p>
            <h2 id="beyond-title" className="display-heading hero-heading">Beyond code</h2>
          </FadeIn>
          <FadeIn delay={0.08} y={12}>
            <p className="beyond-lead">
              The interests that shape how I think about interactivity, visual storytelling, and learning outside production code.
            </p>
          </FadeIn>
        </div>

        <div className="beyond-bento">
          {interests.map((item, i) => {
            const Icon = icons[i] ?? Cpu;
            const meta = BEYOND_META[i] ?? BEYOND_META[0];
            const isActive = selectedIdx === i;
            return (
              <FadeIn key={item.name} delay={i * 0.05} y={14} className={meta.span}>
                <article
                  className={`beyond-card${isActive ? ' is-active' : ''}`}
                  style={{ '--bc-accent': meta.accent, '--bc-glow': meta.glow } as CSSProperties}
                  onPointerMove={handleSpotlight}
                  onMouseEnter={() => setSelectedIdx(i)}
                  onFocus={() => setSelectedIdx(i)}
                  tabIndex={0}
                >
                  <span className="beyond-watermark" aria-hidden="true">{meta.idx}</span>

                  <div className="beyond-card-top">
                    <span className="beyond-icon" aria-hidden="true"><Icon size={20} /></span>
                    <span className="beyond-tag">{meta.tag}</span>
                  </div>

                  <div className="beyond-card-copy">
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                  </div>

                  <div className="beyond-card-foot">
                    <span className="beyond-takeaway">{meta.takeaway}</span>
                    {'link' in meta && meta.link && (
                      <a className="beyond-link" href={meta.link.href}>
                        {meta.link.label} →
                      </a>
                    )}
                  </div>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
