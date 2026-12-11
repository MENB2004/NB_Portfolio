import { useRef, useState } from 'react';
import { ArrowUpRight, Github, Hand, Waves, X } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import LiveProjectButton from '../components/LiveProjectButton';
import { projects, type Project } from '../data/portfolio';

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
  return <div className={'concept-art art-' + project.id} aria-label={project.name + ' project illustration'} role="img">
    <div className="art-rings" aria-hidden="true"><i /><i /><i /></div>
    {project.id === 'vaakyasign' ? <Hand aria-hidden="true" /> : project.id === 'aquaguard' ? <Waves aria-hidden="true" /> : <span>{project.name}</span>}
  </div>;
}

function Links({ project }: { project: Project }) {
  return <>{project.repository && <a className="inline-link" href={project.repository} target="_blank" rel="noreferrer"><Github size={16} aria-hidden="true" /> GitHub</a>}
    {project.demo && <LiveProjectButton url={project.demo} />}</>;
}

export default function ProjectsSection() {
  const [selected, setSelected] = useState<Project | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  function open(project: Project) {
    setSelected(project);
    dialog.current?.showModal();
  }
  return <section id="projects" aria-labelledby="projects-title" className="projects-section section-space frame">
    <FadeIn><h2 id="projects-title" className="display-heading hero-heading">Projects</h2></FadeIn>
    <div className="project-list">{projects.map((project, i) => <FadeIn key={project.id} y={24} duration={0.5}>
      <article className={'project-card project-' + project.id}>
        <div className="project-copy">
          <div className="project-meta"><span className="project-number">{String(i + 1).padStart(2, '0')}</span><span>{project.category}</span></div>
          <h3>{project.name}</h3>
          <p className="body-copy">{project.description}</p>
          {project.stack.length > 0 && <ul className="tags" aria-label="Technology stack">{project.stack.map(tech => <li key={tech}>{tech}</li>)}</ul>}
          <p className="project-status"><i aria-hidden="true" />{project.status}</p>
          <div className="project-links"><button className="detail-link" type="button" onClick={() => open(project)} aria-label={'View details for ' + project.name} aria-haspopup="dialog">Project details <ArrowUpRight size={16} /></button><Links project={project} /></div>
        </div>
        <button type="button" className="project-preview" onClick={() => open(project)} aria-haspopup="dialog" aria-label={'Preview ' + project.name}>
          <ProjectVisual project={project} /><span className="preview-arrow"><ArrowUpRight size={18} /></span>
        </button>
      </article>
    </FadeIn>)}</div>
    <dialog ref={dialog} className="project-dialog" aria-labelledby="project-dialog-title"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onClose={() => setSelected(null)}>
      <div className="dialog-content">
        <button type="button" className="dialog-close" onClick={() => dialog.current?.close()} aria-label="Close project details"><X size={21} /></button>
        {selected && <>
          <p className="dialog-category">{selected.category}</p>
          <h2 id="project-dialog-title">{selected.name}</h2>
          <p className="project-status"><i aria-hidden="true" />{selected.status}</p>
          <figure><div className={'dialog-visual project-' + selected.id}><ProjectVisual key={selected.id} project={selected} /></div>
            <figcaption>{selected.image?.caption ?? 'Project illustration'}</figcaption></figure>
          {selected.details.map(line => <p className="body-copy" key={line}>{line}</p>)}
          <div className="project-links"><Links project={selected} /></div>
        </>}
      </div>
    </dialog>
  </section>;
}
