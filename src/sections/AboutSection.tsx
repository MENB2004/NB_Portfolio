import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion';
import FadeIn from '../components/FadeIn';
import AnimatedText from '../components/AnimatedText';
import ContactButton from '../components/ContactButton';
import { aboutPillars, profile } from '../data/portfolio';

const decorations = ['moon', 'sculpture', 'brick', 'cluster'];
function Decoration({ name, mx, my }: { name: string; mx: MotionValue<number>; my: MotionValue<number> }) {
  const x = useSpring(useTransform(mx, v => v * 18), { stiffness: 75, damping: 18 });
  const y = useSpring(useTransform(my, v => v * 18), { stiffness: 75, damping: 18 });
  const reduced = useReducedMotion();
  return <motion.img className={'about-decor decor-' + name} alt="" draggable={false} loading="lazy" decoding="async"
    src={'/decor/' + name + '.webp'} width={180} height={180} onError={e => { e.currentTarget.hidden = true; }} style={reduced ? undefined : { x, y }} />;
}

export default function AboutSection() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const reduced = useReducedMotion();
  return <section id="about" aria-labelledby="about-title" className="about-section section-space" onPointerMove={e => {
    if (reduced || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }}>
    {decorations.map(name => <Decoration key={name} name={name} mx={mx} my={my} />)}
    <div className="about-content frame">
      <FadeIn><h2 id="about-title" className="display-heading hero-heading">About me</h2></FadeIn>
      <div className="about-text">{profile.about.map(text => <AnimatedText key={text} text={text} />)}</div>
      <div className="about-pillars" aria-label="Core focus areas">
        {aboutPillars.map((pillar, i) => (
          <FadeIn key={pillar.label} delay={i * 0.05} y={14}>
            <article className="about-pillar">
              <p className="small-label">{pillar.label}</p>
              <h3>{pillar.title}</h3>
              <p>{pillar.description}</p>
            </article>
          </FadeIn>
        ))}
      </div>
      <ContactButton />
    </div>
  </section>;
}
