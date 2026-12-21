import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Github,
  Grid3X3,
  Layers,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import FadeIn from '../components/FadeIn';
import LiveProjectButton from '../components/LiveProjectButton';
import { projects, type Project } from '../data/portfolio';

const AUTO_ADVANCE_MS = 5000;

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Web & Full-Stack' },
  { id: 'ai-mobile', label: 'AI & Mobile' },
  { id: 'cybersecurity', label: 'Cybersecurity' },
] as const;

const PROJECT_ACCENTS: Record<string, string> = {
  brnweb: 'rgba(226, 108, 255, 0.24)',
  vaakyasign: 'rgba(84, 178, 255, 0.24)',
  password: 'rgba(245, 194, 96, 0.22)',
  'bus-management': 'rgba(116, 140, 255, 0.24)',
  naam: 'rgba(63, 212, 162, 0.23)',
  'smart-resume': 'rgba(182, 128, 255, 0.25)',
  pitchpulse: 'rgba(86, 227, 110, 0.22)',
  'department-library': 'rgba(130, 168, 255, 0.23)',
  'malayalam-qa': 'rgba(235, 132, 196, 0.22)',
};

function ProjectVisual({ project }: { project: Project }) {
  const { image, sourcePreview } = project;
  const picture = (
    <img
      className={sourcePreview ? 'source-icon' : 'project-image'}
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
  if (!sourcePreview) return picture;
  return (
    <span className="source-preview">
      <span className="source-file">
        {picture}
        <span>{sourcePreview.file}</span>
      </span>
      <code>{sourcePreview.excerpt}</code>
    </span>
  );
}

function Links({ project }: { project: Project }) {
  return (
    <>
      {project.repository && (
        <a className="inline-link" href={project.repository} target="_blank" rel="noreferrer">
          <Github size={15} aria-hidden="true" /> GitHub
        </a>
      )}
      {project.demo && <LiveProjectButton url={project.demo} />}
    </>
  );
}

function handleSpotlight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  const relX = (event.clientX - box.left) / Math.max(1, box.width);
  const relY = (event.clientY - box.top) / Math.max(1, box.height);
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
  event.currentTarget.style.setProperty('--px', ((relX - 0.5) * 2).toFixed(3));
  event.currentTarget.style.setProperty('--py', ((relY - 0.5) * 2).toFixed(3));
}

function resetSpotlightParallax(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--px', '0');
  event.currentTarget.style.setProperty('--py', '0');
}

function getRelativeOffset(index: number, active: number, length: number): number {
  if (length <= 1) return 0;
  let diff = index - active;
  if (length === 2) return diff;
  const half = Math.floor(length / 2);
  while (diff > half) diff -= length;
  while (diff < -half) diff += length;
  return diff;
}

interface ProjectsSectionProps {
  selected: Project | null;
  onOpen: (project: Project) => void;
  onClose: () => void;
}

export default function ProjectsSection({ selected, onOpen, onClose }: ProjectsSectionProps) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [layout, setLayout] = useState<'spotlight' | 'grid'>('spotlight');
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof matchMedia === 'function' ? matchMedia('(max-width: 760px)').matches : false,
  );
  const dragStart = useRef<{ x: number; y: number; active: boolean; locked: boolean; didDrag: boolean }>({
    x: 0,
    y: 0,
    active: false,
    locked: false,
    didDrag: false,
  });
  const thumbsRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();

  const pool = filter === 'all' ? projects : projects.filter(project => project.filterGroup === filter);
  const total = pool.length;
  const safeIndex = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const activeProject = pool[safeIndex] ?? projects[0];
  const stageAccent = PROJECT_ACCENTS[activeProject.id] ?? 'rgba(164, 118, 255, 0.24)';

  const autoActive = layout === 'spotlight' && autoPlay && !selected && !isDragging && !reduced && total > 1;

  useEffect(() => {
    const query = matchMedia('(max-width: 760px)');
    const sync = () => setIsNarrow(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const stepBy = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setActiveIndex(prev => ((prev + delta) % total + total) % total);
      setCycleKey(k => k + 1);
    },
    [total],
  );

  // Continuous 5-second auto-advance timer (pauses only when user pauses, drags, opens modal, or prefers reduced motion).
  useEffect(() => {
    if (!autoActive) return;
    const id = window.setInterval(() => {
      setActiveIndex(prev => (prev + 1) % total);
      setCycleKey(k => k + 1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [autoActive, total, cycleKey]);

  // Keep active thumbnail visible inside the horizontal thumbnail rail without scrolling the page.
  useEffect(() => {
    const rail = thumbsRef.current;
    if (!rail || layout !== 'spotlight') return;
    const activeBtn = rail.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!activeBtn) return;
    const targetLeft = activeBtn.offsetLeft - (rail.clientWidth - activeBtn.offsetWidth) / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [safeIndex, filter, layout, reduced]);

  useEffect(() => {
    let frame = 0;
    const openHash = () => {
      cancelAnimationFrame(frame);
      const index = projects.findIndex(item => location.hash === '#project-' + item.id);
      if (index === -1) {
        dialog.current?.close();
        return;
      }
      const project = projects[index];
      setFilter('all');
      setActiveIndex(index);
      setCycleKey(k => k + 1);
      frame = requestAnimationFrame(() => {
        const target =
          document.getElementById('project-' + project.id) ??
          document.getElementById('projects');
        target?.scrollIntoView({ behavior: 'instant' });
        onOpen(project);
      });
    };
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openHash);
    };
  }, [onOpen]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (selected && !el.open) {
      el.showModal();
      el.scrollTop = 0;
    } else if (!selected && el.open) {
      el.close();
    }
  }, [selected]);

  function handleFilterChange(next: (typeof FILTERS)[number]['id']) {
    setFilter(next);
    setActiveIndex(0);
    setDragOffset(0);
    setCycleKey(k => k + 1);
  }

  function onStageKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (total <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepBy(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === ' ') {
      const target = event.target as HTMLElement;
      if (!target.closest('a, button')) {
        event.preventDefault();
        setAutoPlay(prev => !prev);
      }
    }
  }

  function onStagePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (total <= 1) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('a, button')) return;
    dragStart.current = { x: event.clientX, y: event.clientY, active: true, locked: false, didDrag: false };
    setIsDragging(true);
    setDragOffset(0);
  }

  function onStagePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = dragStart.current;
    if (!state.active) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (!state.locked) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        state.active = false;
        setIsDragging(false);
        setDragOffset(0);
        return;
      }
      if (Math.abs(dx) > 10) state.locked = true;
    }
    if (state.locked) {
      if (Math.abs(dx) > 14) state.didDrag = true;
      setDragOffset(Math.max(-180, Math.min(180, dx)));
    }
  }

  function finishDrag() {
    if (!dragStart.current.active) return;
    const moved = dragOffset;
    dragStart.current.active = false;
    dragStart.current.locked = false;
    setIsDragging(false);
    setDragOffset(0);
    if (moved < -55) stepBy(1);
    else if (moved > 55) stepBy(-1);
  }

  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="projects-section section-space"
      data-chapter="03"
    >
      <div className="frame">
        <div className="projects-header">
          <FadeIn>
            <p className="chapter-eyebrow">
              <Layers size={13} aria-hidden="true" />
              <span>Chapter 03 · Selected work</span>
            </p>
            <h2 id="projects-title" className="display-heading hero-heading">
              Ideas Became Projects
            </h2>
            <p className="projects-subtitle">
              Auto-advancing every 5 seconds — swipe, use arrows, or click any peeking slide to take control.
            </p>
          </FadeIn>

          <div className="projects-controls">
            <div className="projects-filter" role="group" aria-label="Filter projects by category">
              {FILTERS.map(item => {
                const count =
                  item.id === 'all'
                    ? projects.length
                    : projects.filter(p => p.filterGroup === item.id).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="projects-filter-btn"
                    aria-pressed={filter === item.id}
                    onClick={() => handleFilterChange(item.id)}
                  >
                    <span>{item.label}</span>
                    <em>{count}</em>
                  </button>
                );
              })}
            </div>

            <div className="case-layout-control" role="group" aria-label="Project layout">
              <button
                type="button"
                aria-pressed={layout === 'spotlight'}
                onClick={() => setLayout('spotlight')}
              >
                <Sparkles size={13} aria-hidden="true" /> Spotlight
              </button>
              <button
                type="button"
                aria-pressed={layout === 'grid'}
                onClick={() => setLayout('grid')}
              >
                <Grid3X3 size={13} aria-hidden="true" /> Grid
              </button>
            </div>
          </div>
        </div>

        {/* Hidden anchors so deep links #project-<id> always resolve cleanly */}
        <div className="sr-only" aria-hidden="true">
          {projects.map(p => (
            <span key={p.id} id={'project-' + p.id} />
          ))}
        </div>

        {layout === 'spotlight' ? (
          <div
            className="spotlight-shell"
            style={{ '--stage-accent': stageAccent } as React.CSSProperties}
          >
            <div
              className="spotlight-stage"
              role="region"
              aria-roledescription="carousel"
              aria-label="Featured projects carousel"
              tabIndex={0}
              data-dragging={isDragging || undefined}
              data-single={total <= 1 || undefined}
              onKeyDown={onStageKeyDown}
              onPointerDown={onStagePointerDown}
              onPointerMove={onStagePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onPointerLeave={finishDrag}
            >
              {/* Dynamic per-project ambient stage glow */}
              <div className="spotlight-aura" aria-hidden="true" />

              {total > 1 && (
                <>
                  <button
                    type="button"
                    className="spotlight-nav spotlight-prev"
                    onClick={() => stepBy(-1)}
                    aria-label="Previous project"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="spotlight-nav spotlight-next"
                    onClick={() => stepBy(1)}
                    aria-label="Next project"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </>
              )}

              <div className="spotlight-track">
                {pool.map((project, index) => {
                  const rel = getRelativeOffset(index, safeIndex, total);
                  const isActive = rel === 0;
                  const isNeighbor = Math.abs(rel) === 1;
                  const isVisible = isActive || (isNeighbor && !isNarrow);
                  const number = projects.indexOf(project) + 1;
                  const title = project.displayTitle ?? project.name;
                  const cardAccent = PROJECT_ACCENTS[project.id] ?? 'rgba(164, 118, 255, 0.2)';

                  const baseX = isActive ? 0 : rel < 0 ? -72 : 72;
                  const xExpr = isActive && isDragging ? `calc(${baseX}% + ${dragOffset}px)` : `${baseX}%`;
                  const scale = isActive ? 1 : isNeighbor ? 0.84 : 0.72;
                  const opacity = isActive ? 1 : isNeighbor && !isNarrow ? 0.46 : 0;
                  const rotateY = reduced || isActive ? 0 : rel < 0 ? 13 : -13;
                  const zIndex = isActive ? 3 : isNeighbor ? 2 : 1;

                  return (
                    <motion.article
                      key={project.id}
                      className={`spotlight-card project-${project.id}`}
                      data-active={isActive || undefined}
                      data-neighbor={isNeighbor || undefined}
                      aria-hidden={!isVisible || undefined}
                      onPointerMove={isActive ? handleSpotlight : undefined}
                      onPointerLeave={isActive ? resetSpotlightParallax : undefined}
                      onClick={() => {
                        if (dragStart.current.didDrag) {
                          dragStart.current.didDrag = false;
                          return;
                        }
                        if (!isActive && isNeighbor) {
                          setActiveIndex(index);
                          setCycleKey(k => k + 1);
                        }
                      }}
                      initial={false}
                      animate={{
                        x: xExpr,
                        scale: reduced ? 1 : scale,
                        opacity,
                        rotateY,
                      }}
                      transition={
                        isDragging || reduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 240, damping: 27, mass: 0.9 }
                      }
                      style={
                        {
                          zIndex,
                          pointerEvents: isVisible ? 'auto' : 'none',
                          '--card-accent': cardAccent,
                        } as React.CSSProperties
                      }
                    >
                      <span className="spotlight-watermark" aria-hidden="true">
                        {String(number).padStart(2, '0')}
                      </span>

                      <div className="spotlight-copy">
                        <div className="spotlight-meta-row">
                          <span className="project-number">
                            {String(number).padStart(2, '0')}
                          </span>
                          <span className="spotlight-cat">{project.category}</span>
                          <span className="spotlight-status">
                            <i aria-hidden="true" />
                            {project.status}
                          </span>
                        </div>

                        <h3>{title}</h3>
                        {project.context && (
                          <p className="project-context-tag">{project.context}</p>
                        )}
                        <p className="spotlight-desc">{project.description}</p>
                        <p className="spotlight-problem">{project.caseStudy.problem}</p>

                        <ul aria-label="Technology stack" className="tags spotlight-tags">
                          {project.stack.map(tech => (
                            <li key={tech}>{tech}</li>
                          ))}
                        </ul>

                        <div className="project-links spotlight-actions">
                          <button
                            className="detail-link case-open"
                            type="button"
                            data-cursor={isActive ? 'Study' : undefined}
                            tabIndex={isActive ? 0 : -1}
                            onClick={e => {
                              e.stopPropagation();
                              if (!isActive) {
                                setActiveIndex(index);
                                setCycleKey(k => k + 1);
                                return;
                              }
                              onOpen(project);
                            }}
                            aria-haspopup="dialog"
                            aria-label={'Read case study for ' + title}
                          >
                            Case study <ArrowUpRight size={15} aria-hidden="true" />
                          </button>
                          {isActive && <Links project={project} />}
                        </div>
                      </div>

                      <div className="spotlight-visuals" aria-label={title + ' previews'}>
                        <div className="spotlight-primary">
                          <ProjectVisual project={project} />
                        </div>
                        <div className="spotlight-detail-wrap">
                          <img
                            className="spotlight-detail"
                            src={project.detailImage.src}
                            width={project.detailImage.width}
                            height={project.detailImage.height}
                            alt={project.detailImage.alt}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                        </div>
                      </div>

                      {!isActive && isNeighbor && (
                        <span className="spotlight-peek-hint" aria-hidden="true">
                          Click to focus
                        </span>
                      )}

                      {isActive && autoActive && (
                        <span
                          key={`bar-${cycleKey}-${safeIndex}`}
                          className="spotlight-card-timer"
                          aria-hidden="true"
                          style={{ animationDuration: `${AUTO_ADVANCE_MS}ms` }}
                        />
                      )}
                    </motion.article>
                  );
                })}
              </div>
            </div>

            {total > 0 && (
              <div className="spotlight-footer">
                <div className="spotlight-footer-top">
                  <div className="spotlight-counter" aria-live="polite">
                    <strong>{String(safeIndex + 1).padStart(2, '0')}</strong>
                    <span>/ {String(total).padStart(2, '0')}</span>
                    <em>{activeProject.displayTitle ?? activeProject.name}</em>
                  </div>

                  {total > 1 && !reduced && (
                    <button
                      type="button"
                      className="spotlight-autoplay-btn"
                      aria-pressed={!autoPlay}
                      aria-label={autoPlay ? 'Pause automatic slide rotation' : 'Resume automatic slide rotation'}
                      onClick={() => {
                        setAutoPlay(prev => !prev);
                        setCycleKey(k => k + 1);
                      }}
                    >
                      <span className={`autoplay-dot${autoActive ? ' is-live' : ''}`} aria-hidden="true" />
                      {autoPlay ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
                      <span>{autoPlay ? 'Auto · 5s' : 'Paused'}</span>
                    </button>
                  )}
                </div>

                {total > 1 && (
                  <div
                    ref={thumbsRef}
                    className="spotlight-thumbs"
                    role="tablist"
                    aria-label="Choose a project slide"
                  >
                    {pool.map((project, idx) => {
                      const thumb = project.sourcePreview ? project.detailImage : project.image;
                      const isCurrent = idx === safeIndex;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={`Slide ${idx + 1}: ${project.displayTitle ?? project.name}`}
                          className="spotlight-thumb"
                          onClick={() => {
                            setActiveIndex(idx);
                            setCycleKey(k => k + 1);
                          }}
                        >
                          <img
                            src={thumb.src}
                            width={thumb.width}
                            height={thumb.height}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                          <span>{project.name}</span>
                          {isCurrent && autoActive && (
                            <i
                              key={`thumb-t-${cycleKey}-${safeIndex}`}
                              className="thumb-timer-bar"
                              aria-hidden="true"
                              style={{ animationDuration: `${AUTO_ADVANCE_MS}ms` }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="spotlight-progress" aria-hidden="true">
                  <span
                    style={{
                      width: `${total > 0 ? ((safeIndex + 1) / total) * 100 : 100}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="spotlight-grid">
            {pool.map((project, idx) => {
              const number = projects.indexOf(project) + 1;
              const title = project.displayTitle ?? project.name;
              const thumb = project.sourcePreview ? project.detailImage : project.image;
              return (
                <motion.article
                  key={project.id}
                  className={`sgrid-card project-${project.id}`}
                  onPointerMove={handleSpotlight}
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : idx * 0.04 }}
                >
                  <div className="sgrid-media">
                    <img
                      src={thumb.src}
                      width={thumb.width}
                      height={thumb.height}
                      alt={thumb.alt}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="sgrid-num">{String(number).padStart(2, '0')}</span>
                  </div>
                  <div className="sgrid-body">
                    <p className="sgrid-cat">{project.category}</p>
                    <h3>{title}</h3>
                    <p className="sgrid-desc">{project.description}</p>
                    <ul aria-label="Technology stack" className="tags sgrid-tags">
                      {project.stack.slice(0, 4).map(tech => (
                        <li key={tech}>{tech}</li>
                      ))}
                    </ul>
                    <div className="project-links sgrid-links">
                      <button
                        className="detail-link case-open"
                        type="button"
                        data-cursor="Study"
                        onClick={() => onOpen(project)}
                        aria-haspopup="dialog"
                        aria-label={'Read case study for ' + title}
                      >
                        Case study <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                      <Links project={project} />
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <dialog
        ref={dialog}
        className="project-dialog"
        aria-labelledby="project-dialog-title"
        onClick={e => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onClose={() => {
          if (dialog.current?.open) return;
          if (selected && location.hash === '#project-' + selected.id) {
            history.replaceState(null, '', '#projects');
          }
          onClose();
        }}
      >
        <div className="dialog-content">
          <button
            type="button"
            className="dialog-close"
            onClick={() => dialog.current?.close()}
            aria-label="Close case study"
          >
            <X size={21} aria-hidden="true" />
          </button>
          {selected && (
            <>
              <p className="dialog-category">
                {[selected.displayTitle ? selected.name : '', selected.category, selected.context]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h2 id="project-dialog-title">{selected.displayTitle ?? selected.name}</h2>
              <p className="project-status">
                <i aria-hidden="true" />
                {selected.status}
              </p>
              <figure>
                <div className={'dialog-visual project-' + selected.id}>
                  <ProjectVisual key={selected.id} project={selected} />
                </div>
                <figcaption>
                  {selected.image.caption}
                  {selected.sourcePreview && (
                    <a
                      className="inline-link"
                      href={selected.sourcePreview.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View source lines <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  )}
                </figcaption>
              </figure>

              <figure className="case-second-figure">
                <img
                  src={selected.detailImage.src}
                  width={selected.detailImage.width}
                  height={selected.detailImage.height}
                  alt={selected.detailImage.alt}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>{selected.detailImage.alt}</figcaption>
              </figure>

              <div className="case-study-grid">
                <div className="dialog-block">
                  <p className="small-label">01 · The Problem</p>
                  <p className="body-copy">{selected.caseStudy.problem}</p>
                </div>

                <div className="dialog-block">
                  <p className="small-label">02 · The Idea</p>
                  <p className="body-copy">{selected.caseStudy.idea}</p>
                </div>

                <div className="dialog-block">
                  <p className="small-label">03 · The Approach</p>
                  <p className="body-copy">{selected.caseStudy.approach}</p>
                </div>

                <div className="dialog-block">
                  <p className="small-label">04 · Technologies Used</p>
                  {selected.stack.length > 0 && (
                    <ul className="tags dialog-stack" aria-label="Technology stack">
                      {selected.stack.map(tech => (
                        <li key={tech}>{tech}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="dialog-block">
                  <p className="small-label">05 · What I Learned</p>
                  <p className="body-copy">{selected.caseStudy.learned}</p>
                </div>

                <div className="dialog-block">
                  <p className="small-label">06 · Result & Current Status</p>
                  <p className="body-copy">{selected.caseStudy.result}</p>
                </div>
              </div>

              <div className="project-links dialog-actions">
                <Links project={selected} />
              </div>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
