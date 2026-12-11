import { useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Bus,
  ChevronDown,
  ChevronUp,
  FileText,
  Flame,
  Github,
  Hand,
  Languages,
  X,
} from 'lucide-react';
import FadeIn from '../components/FadeIn';
import LiveProjectButton from '../components/LiveProjectButton';
import { projects, type Project } from '../data/portfolio';

const INITIAL_VISIBLE = 6;

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Web & Full-Stack' },
  { id: 'ai-mobile', label: 'AI & Mobile' },
  { id: 'cybersecurity', label: 'Cybersecurity' },
] as const;

const CONCEPT_STEPS: Record<string, string[]> = {
  brnweb: ['English & മലയാളം', '11 Moods', 'Safety Filter', 'Share Card'],
  vaakyasign: ['Sign Video', 'Word Model', 'Gloss Map', '3D Avatar'],
  'bus-management': ['Admin', 'Driver', 'Parent', 'Supabase'],
  'smart-resume': ['ATS Score', 'Gemini AI', 'Job Match', 'PDF Export'],
  pitchpulse: ['Live 48h', 'xG Telemetry', 'Recharts', 'Forecast'],
  'department-library': ['Catalog', 'Circulation', 'JWT Auth', 'MERN'],
  'malayalam-qa': ['OCR Ingest', 'FAISS', 'Knowledge Graph', 'XLM-R QA'],
};

function ConceptIcon({ id }: { id: string }) {
  switch (id) {
    case 'brnweb':
      return <Flame size={34} aria-hidden="true" />;
    case 'vaakyasign':
      return <Hand size={34} aria-hidden="true" />;
    case 'bus-management':
      return <Bus size={34} aria-hidden="true" />;
    case 'smart-resume':
      return <FileText size={34} aria-hidden="true" />;
    case 'pitchpulse':
      return <Activity size={34} aria-hidden="true" />;
    case 'department-library':
      return <BookOpen size={34} aria-hidden="true" />;
    case 'malayalam-qa':
      return <Languages size={34} aria-hidden="true" />;
    default:
      return null;
  }
}

function ProjectVisual({ project }: { project: Project }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (project.image && !failed) {
    return (
      <img
        className={'project-image' + (loaded ? ' is-loaded' : '')}
        src={project.image.src}
        alt={project.image.alt}
        width={project.image.width}
        height={project.image.height}
        style={{ aspectRatio: `${project.image.width} / ${project.image.height}` }}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    );
  }

  const label = project.displayTitle ?? project.name;
  const steps = CONCEPT_STEPS[project.id] ?? [project.category, project.status];

  return (
    <div className={'concept-art art-' + project.id} aria-label={label + ' project visual'} role="img">
      <div className="art-rings" aria-hidden="true"><i /><i /><i /></div>
      <div className="concept-center">
        <ConceptIcon id={project.id} />
        <span className="concept-title">{label}</span>
        {project.context && <span className="concept-sub">{project.context}</span>}
        <div className="concept-flow" aria-hidden="true">
          {steps.map(step => <span key={step}>{step}</span>)}
        </div>
      </div>
    </div>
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

export default function ProjectsSection() {
  const [selected, setSelected] = useState<Project | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [showAll, setShowAll] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const filteredProjects = filter === 'all' ? projects : projects.filter(p => p.filterGroup === filter);
  const canToggle = filteredProjects.length > INITIAL_VISIBLE;
  const visibleProjects = canToggle && !showAll ? filteredProjects.slice(0, INITIAL_VISIBLE) : filteredProjects;
  const hiddenCount = filteredProjects.length - INITIAL_VISIBLE;

  function open(project: Project) {
    setSelected(project);
    dialog.current?.showModal();
  }

  function handleFilterChange(next: (typeof FILTERS)[number]['id']) {
    setFilter(next);
    setShowAll(false);
  }

  return (
    <section id="projects" aria-labelledby="projects-title" className="projects-section section-space">
      <div className="frame">
        <div className="projects-header">
          <FadeIn>
            <p className="small-label">Portfolio showcase</p>
            <h2 id="projects-title" className="display-heading hero-heading">Selected Work</h2>
            <p className="projects-subtitle">A collection of things I&apos;ve built.</p>
          </FadeIn>

          <div className="projects-filter" role="group" aria-label="Filter projects by category">
            {FILTERS.map(item => (
              <button
                key={item.id}
                type="button"
                className="projects-filter-btn"
                aria-pressed={filter === item.id}
                onClick={() => handleFilterChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="project-grid">
          {visibleProjects.map(project => {
            const projectNumber = projects.findIndex(p => p.id === project.id) + 1;
            const heading = project.displayTitle ?? project.name;
            const cardTags = project.stack.slice(0, 4);
            const extraTagCount = project.stack.length - cardTags.length;

            return (
              <FadeIn key={project.id} y={18} duration={0.4}>
                <article className={'project-card project-' + project.id}>
                  <button
                    type="button"
                    className="project-preview"
                    onClick={() => open(project)}
                    aria-haspopup="dialog"
                    aria-label={'Preview ' + heading}
                  >
                    <ProjectVisual project={project} />
                    <span className="preview-arrow"><ArrowUpRight size={16} aria-hidden="true" /></span>
                  </button>

                  <div className="project-copy">
                    <div className="project-meta">
                      <span className="project-number">{String(projectNumber).padStart(2, '0')}</span>
                      <span className="project-cat">{project.category}</span>
                    </div>

                    {(project.displayTitle || project.context) && (
                      <p className="project-context-tag">
                        {[project.displayTitle ? project.name : '', project.context].filter(Boolean).join(' · ')}
                      </p>
                    )}

                    <h3>{heading}</h3>
                    <p className="project-desc">{project.description}</p>

                    {cardTags.length > 0 && (
                      <ul className="tags" aria-label="Technology stack">
                        {cardTags.map(tech => <li key={tech}>{tech}</li>)}
                        {extraTagCount > 0 && <li className="tag-more">+{extraTagCount}</li>}
                      </ul>
                    )}

                    <div className="project-card-foot">
                      <p className="project-status"><i aria-hidden="true" />{project.status}</p>
                      <div className="project-links">
                        <button
                          className="detail-link"
                          type="button"
                          onClick={() => open(project)}
                          aria-label={'View details for ' + heading}
                          aria-haspopup="dialog"
                        >
                          Details <ArrowUpRight size={15} aria-hidden="true" />
                        </button>
                        <Links project={project} />
                      </div>
                    </div>
                  </div>
                </article>
              </FadeIn>
            );
          })}
        </div>

        {canToggle && (
          <div className="projects-more-wrap">
            <button
              type="button"
              className="projects-more-btn"
              aria-expanded={showAll}
              onClick={() => setShowAll(prev => !prev)}
            >
              {showAll ? (
                <>
                  Show Less <ChevronUp size={16} aria-hidden="true" />
                </>
              ) : (
                <>
                  Show More ({hiddenCount} more) <ChevronDown size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <dialog
        ref={dialog}
        className="project-dialog"
        aria-labelledby="project-dialog-title"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onClose={() => setSelected(null)}
      >
        <div className="dialog-content">
          <button
            type="button"
            className="dialog-close"
            onClick={() => dialog.current?.close()}
            aria-label="Close project details"
          >
            <X size={21} aria-hidden="true" />
          </button>
          {selected && (
            <>
              <p className="dialog-category">
                {[selected.displayTitle ? selected.name : '', selected.category, selected.context].filter(Boolean).join(' · ')}
              </p>
              <h2 id="project-dialog-title">{selected.displayTitle ?? selected.name}</h2>
              <p className="project-status"><i aria-hidden="true" />{selected.status}</p>
              <figure>
                <div className={'dialog-visual project-' + selected.id}>
                  <ProjectVisual key={selected.id} project={selected} />
                </div>
                <figcaption>{selected.image?.caption ?? (selected.displayTitle ?? selected.name) + ' overview'}</figcaption>
              </figure>
              <div className="dialog-sections">
                <div className="dialog-block">
                  <p className="small-label">Problem Statement</p>
                  <p className="body-copy">{selected.problemStatement}</p>
                </div>
                <div className="dialog-block">
                  <p className="small-label">Solution</p>
                  <p className="body-copy">{selected.solution}</p>
                </div>
                <div className="dialog-block">
                  <p className="small-label">My Contribution</p>
                  <p className="body-copy">{selected.contribution}</p>
                </div>
                {selected.details.length > 0 && (
                  <div className="dialog-block">
                    <p className="small-label">Implementation Notes</p>
                    {selected.details.map(line => <p className="body-copy" key={line}>{line}</p>)}
                  </div>
                )}
              </div>
              {selected.stack.length > 0 && (
                <ul className="tags" aria-label="Technology stack">
                  {selected.stack.map(tech => <li key={tech}>{tech}</li>)}
                </ul>
              )}
              <div className="project-links">
                <Links project={selected} />
              </div>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
