import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { skillGroups } from '../data/portfolio';
const technologies = skillGroups.flatMap(group => group.skills.slice(0, 2).map(s => s.name));

export default function MarqueeSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -130]);
  const reduced = useReducedMotion();
  return <div ref={ref} aria-hidden="true" className="tech-strip">
    <motion.div className="tech-track" style={{ x: reduced ? 0 : x }}>
      {[...technologies, ...technologies, ...technologies].map((name, index) => <span key={index}><i />{name}</span>)}
    </motion.div>
  </div>;
}
