import { useRef, useState } from 'react';
import { ArrowUpRight, Github, Hand, Waves, X } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import LiveProjectButton from '../components/LiveProjectButton';
import { projects, type Project } from '../data/portfolio';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'cybersecurity', label: 'Cybersecurity' },
  { id: 'full-stack', label: 'Full-Stack & Community' },
  { id: 'ai-3d', label: 'AI & 3D Tech' },
] as const;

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
  const steps =
    project.id === 'vaakyasign'
      ? ['Sign Video', 'Word Recognition', 'Gloss Map', '3D Avatar']
      : project.id === 'aquaguard'
        ? ['Water Contamination', 'Community Impact', 'Clean Access Scope']
        : [project.category, project.status];

  return (
    <div className={'concept-art art-' + project.id} aria-label={project.name + ' architecture illustration'} role="img">
      <div className="art-rings" aria-hidden="true"><i /><i /><i /></div>
      <div className="concept-center">
        {project.id === 'vaakyasign' ? (
          <Hand size={44} aria-hidden="true" />
        ) : project.id === 'aquaguard' ? (
          <Waves size={44} aria-hidden="true" />
        ) : (
          <span>{project.name}</span>
        )}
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
          <Github size={16} aria-hidden="true" /> GitHub
        </a>
      )}
      {project.demo && <LiveProjectButton url={project.demo} />}
    </>
  );
}

export default function ProjectsSection() {
  const [selected, setSelected] = useState<Project | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const dialog = useRef<HTMLDialogElement>(null);

  const visibleProjects = filter === 'all' ? projects : projects.filter(p => p.filterGroup === filter);

  function open(project: Project) {
    setSelected(project);
    dialog.current?.showModal();
  }

  return (
    <section id="projects" aria-labelledby="projects-title" className="projects-section section-space frame">
      <div className="projects-header">
        <FadeIn>
          <h2 id="projects-title" className="display-heading hero-heading">Projects</h2>
        </FadeIn>
        <div className="projects-filter" role="group" aria-label="Filter projects by domain">
          {FILTERS.map(item => (
            <button
              key={item.id}
              type="button"
              className="projects-filter-btn"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="project-list">
        {visibleProjects.map(project => {
          const projectNumber = projects.findIndex(p => p.id === project.id) + 1;
          return (
            <FadeIn key={project.id} y={24} duration={0.5}>
              <article className={'project-card project-' + project.id}>
                <div className="project-copy">
                  <div className="project-meta">
                    <span className="project-number">{String(projectNumber).padStart(2, '0')}</span>
                    <span>{project.category}</span>
                  </div>
                  <h3>{project.name}</h3>
                  <p className="body-copy">{project.description}</p>
                  <div className="project-brief">
                    <p><strong>Problem:</strong> {project.problemStatement}</p>
                    <p><strong>Contribution:</strong> {project.contribution}</p>
                  </div>
                  {project.stack.length > 0 && (
                    <ul className="tags" aria-label="Technology stack">
                      {project.stack.map(tech => <li key={tech}>{tech}</li>)}
                    </ul>
                  )}
                  <p className="project-status"><i aria-hidden="true" />{project.status}</p>
                  <div className="project-links">
                    <button
                      className="detail-link"
                      type="button"
                      onClick={() => open(project)}
                      aria-label={'View details for ' + project.name}
                      aria-haspopup="dialog"
                    >
                      Project details <ArrowUpRight size={16} aria-hidden="true" />
                    </button>
                    <Links project={project} />
                  </div>
                </div>
                <button
                  type="button"
                  className="project-preview"
                  onClick={() => open(project)}
                  aria-haspopup="dialog"
                  aria-label={'Preview ' + project.name}
                >
                  <ProjectVisual project={project} />
                  <span className="preview-arrow"><ArrowUpRight size={18} aria-hidden="true" /></span>
                </button>
              </article>
            </FadeIn>
          );
        })}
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
              <p className="dialog-category">{selected.category}</p>
              <h2 id="project-dialog-title">{selected.name}</h2>
              <p className="project-status"><i aria-hidden="true" />{selected.status}</p>
              <figure>
                <div className={'dialog-visual project-' + selected.id}>
                  <ProjectVisual key={selected.id} project={selected} />
                </div>
                <figcaption>{selected.image?.caption ?? 'Project architecture overview'}</figcaption>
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
