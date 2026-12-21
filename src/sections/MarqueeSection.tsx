import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'framer-motion';
import { projects, type Project } from '../data/portfolio';

const rows = [projects.filter((_, i) => i % 2 === 0), projects.filter((_, i) => i % 2 === 1)];

function FilmRow({ row, progress, reverse }: { row: Project[]; progress: MotionValue<number>; reverse: boolean }) {
  const reduced = useReducedMotion();
  const x = useTransform(progress, [0, 1], reverse ? ['-18%', '-33.3333%'] : ['-33.3333%', '-18%']);
  return <div className="film-viewport">
    <motion.div className="film-track" style={{ x: reduced ? 0 : x }}>
      {(reduced ? [0] : [0, 1, 2]).map(copy => <div className="film-strip" key={copy} aria-hidden={copy ? true : undefined}>
        {row.map(project => {
          const image = project.sourcePreview ? project.detailImage : project.image;
          return <a key={project.id} href={'#project-' + project.id} tabIndex={copy ? -1 : undefined}
            aria-label={'View ' + project.name + ' case study'} className="film-shot">
            <img src={image.src} alt="" width={image.width} height={image.height} loading="lazy" decoding="async" />
            <span>{project.name}</span>
          </a>;
        })}
      </div>)}
    </motion.div>
  </div>;
}

export default function MarqueeSection() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  return <section id="project-film" ref={ref} className="project-film" aria-label="Explore the projects in Chapter 03">
    {rows.map((row, i) => <FilmRow key={i} row={row} progress={scrollYProgress} reverse={i === 1} />)}
  </section>;
}
