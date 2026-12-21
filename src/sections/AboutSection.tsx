import { useMemo, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, FileText, Globe2, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import ContactButton from '../components/ContactButton';
import FadeIn from '../components/FadeIn';
import FloatingObject from '../components/FloatingObject';
import { aboutPillars, education, profile, projects } from '../data/portfolio';

const HEADLINE = "I learn by building something I can put in someone's hands.";

const STORY_LENSES = [
  {
    id: 'naam',
    num: '01',
    label: 'Language',
    question: 'Whose language does the interface speak?',
    text: 'In NAAM, the reporting flow starts in Malayalam. A resident can describe what happened and put the location on a map.',
    Icon: Globe2,
  },
  {
    id: 'vaakyasign',
    num: '02',
    label: 'Access',
    question: 'Who can use it?',
    text: 'VaakyaSign grew around two ways to communicate a phrase. One starts with text and a signing avatar. The other starts with a recorded sign.',
    Icon: UserCheck,
  },
  {
    id: 'password',
    num: '03',
    label: 'Trust',
    question: 'What can they trust?',
    text: 'In our password study, different strength estimates gave the same example different scores. Seeing them side by side made those differences easier to question.',
    Icon: ShieldCheck,
  },
] as const;

function handleSpotlight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

function ManifestoHeading() {
  const reduced = useReducedMotion();
  return (
    <h2 id="about-title" className="about-manifesto">
      {reduced ? (
        HEADLINE
      ) : (
        <>
          <span className="sr-only">{HEADLINE}</span>
          <motion.span
            aria-hidden="true"
            initial="waiting"
            whileInView="read"
            viewport={{ once: true, amount: 0.2 }}
          >
            {HEADLINE.split(' ').map((word, i, words) => (
              <span key={i}>
                <motion.span
                  className="about-word"
                  variants={{
                    waiting: { opacity: 0.35, y: 12 },
                    read: { opacity: 1, y: 0 },
                  }}
                  transition={{ delay: i * 0.04, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
                {i < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </motion.span>
        </>
      )}
    </h2>
  );
}

export default function AboutSection() {
  const [selected, setSelected] = useState(0);
  const reduced = useReducedMotion();

  const projectMap = useMemo(() => new Map(projects.map(p => [p.id, p])), []);
  const activeLens = STORY_LENSES[selected] ?? STORY_LENSES[0];
  const activeProject = projectMap.get(activeLens.id);

  const primaryEdu = education[0];
  const prevEdu = education[1];

  const dossierStats = [
    {
      label: primaryEdu ? primaryEdu.qualification : 'Current',
      value: primaryEdu ? primaryEdu.course : 'Cybersecurity',
      detail: primaryEdu ? `${primaryEdu.institution} · ${primaryEdu.startYear}–${primaryEdu.graduationYear}` : '',
    },
    {
      label: prevEdu ? prevEdu.qualification : 'Undergraduate',
      value: prevEdu ? prevEdu.course : 'Computer Science',
      detail: prevEdu ? `${prevEdu.institution} · ${prevEdu.startYear}–${prevEdu.graduationYear}` : '',
    },
    {
      label: 'Published Work',
      value: `${projects.length} Case Studies`,
      detail: 'Web, AI, mobile & security research',
    },
    {
      label: 'Interfaces',
      value: 'EN · മലയാളം',
      detail: 'Accessible & bilingual product design',
    },
  ];

  return (
    <section id="about" aria-labelledby="about-title" className="about-bento-section section-space">
      <div className="frame">
        <div className="about-bento-head">
          <div>
            <FadeIn>
              <p className="chapter-eyebrow about-eyebrow">
                <Sparkles size={13} aria-hidden="true" />
                <span>About me</span>
              </p>
            </FadeIn>
            <ManifestoHeading />
          </div>
          <FloatingObject asset="sculpture" />
        </div>

        <div className="about-bento-grid">
          {/* Left column: personal story + 4 verified pillars */}
          <div className="about-narrative-col">
            <FadeIn y={14} className="about-bio-card" >
              {profile.about.map((paragraph, idx) => (
                <p key={idx} className={idx === 0 ? 'about-bio-lead' : 'about-bio-copy'}>
                  {paragraph}
                </p>
              ))}
            </FadeIn>

            <div className="about-pillars-grid">
              {aboutPillars.map((pillar, i) => (
                <FadeIn key={pillar.title} delay={i * 0.05} y={14}>
                  <article className="about-pillar-card" onPointerMove={handleSpotlight}>
                    <span className="about-pillar-num">
                      {String(i + 1).padStart(2, '0')} · {pillar.label}
                    </span>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.description}</p>
                  </article>
                </FadeIn>
              ))}
            </div>
          </div>

          {/* Right column: Developer Dossier card */}
          <FadeIn delay={0.08} y={18} className="about-dossier-wrap">
            <aside
              className="about-dossier-card"
              aria-label="Developer dossier"
              onPointerMove={handleSpotlight}
            >
              <div className="dossier-top">
                <div className="dossier-avatar-ring">
                  <img
                    src="/portrait/rest.png"
                    width={96}
                    height={96}
                    alt={`Portrait of ${profile.name}`}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="dossier-identity">
                  <span className="dossier-status">
                    <i aria-hidden="true" /> Building &amp; studying
                  </span>
                  <h3>{profile.name}</h3>
                  <p>{profile.subtitle}</p>
                </div>
              </div>

              <dl className="dossier-stats">
                {dossierStats.map(item => (
                  <div key={item.label} className="dossier-stat">
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                    {item.detail && <small>{item.detail}</small>}
                  </div>
                ))}
              </dl>

              <p className="dossier-tagline">{profile.tagline}</p>

              <div className="dossier-actions">
                <ContactButton />
                {profile.resumePdf && (
                  <a
                    className="dossier-secondary-btn"
                    href={profile.resumePdf}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileText size={16} aria-hidden="true" />
                    Résumé
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>

              <a href="#skills" className="inline-link dossier-next-link">
                Follow those questions into the code <ArrowDownRight size={16} aria-hidden="true" />
              </a>
            </aside>
          </FadeIn>
        </div>

        {/* Bottom row: Interactive Story Lenses with real project screenshots */}
        <div className="about-lenses">
          <div className="about-lenses-top">
            <p className="small-label">Three questions behind my builds</p>
            <div className="about-lens-tabs" role="tablist" aria-label="Explore a design question">
              {STORY_LENSES.map((lens, i) => {
                const Icon = lens.Icon;
                return (
                  <button
                    key={lens.id}
                    type="button"
                    role="tab"
                    aria-selected={selected === i}
                    className="about-lens-tab"
                    onClick={() => setSelected(i)}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{lens.num} · {lens.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeLens.id}
              className="about-lens-panel"
              role="tabpanel"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: reduced ? 0 : 0.24, ease: 'easeOut' }}
            >
              {activeProject && (
                <a
                  href={`#project-${activeProject.id}`}
                  className="about-lens-media"
                  data-cursor="Study"
                  aria-label={`Open ${activeProject.name} case study`}
                >
                  <img
                    src={activeProject.image.src}
                    width={activeProject.image.width}
                    height={activeProject.image.height}
                    alt={activeProject.image.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
              )}

              <div className="about-lens-body">
                <span className="about-lens-num">Question {activeLens.num} · {activeLens.label}</span>
                <h3>{activeLens.question}</h3>
                <p>{activeLens.text}</p>
                {activeProject && (
                  <>
                    <ul className="tags about-lens-tags" aria-label={`${activeProject.name} technologies`}>
                      {activeProject.stack.map(tech => (
                        <li key={tech}>{tech}</li>
                      ))}
                    </ul>
                    <a
                      href={`#project-${activeProject.id}`}
                      className="detail-link about-lens-cta"
                    >
                      Open {activeProject.name} case study <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
