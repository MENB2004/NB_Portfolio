import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import LivingPortrait from '../components/LivingPortrait';
import ContactButton from '../components/ContactButton';
import { profile } from '../data/portfolio';
import { storyMeta } from '../data/story';

export default function HeroSection() {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const parallax = useTransform(scrollYProgress, [0, 1], [0, -30]);

  return <section ref={section} id="home" aria-labelledby="hero-title" className="hero-section" data-chapter="01">
    <motion.div className="hero-atmosphere" aria-hidden="true" style={{ y: reduced ? 0 : parallax }} />
    <div className="hero-title-wrap">
      <FadeIn y={10} duration={.55}>
        <p className="hero-chapter-stamp"><span>{storyMeta.concept}</span><i aria-hidden="true" />Chapter 01 · The Beginning</p>
      </FadeIn>
      <FadeIn delay={.08} y={18}><h1 id="hero-title" className="hero-heading hero-title">{profile.name}</h1></FadeIn>
    </div>
    <div className="hero-stage frame">
      <FadeIn delay={.15} y={12} className="hero-copy">
        <p className="hero-subtitle" aria-label={profile.subtitle}><span>Cybersecurity </span><span>&amp; Software </span><span>Developer</span></p>
        <p className="hero-intro">I’m Nived. I build software in English and Malayalam, and study how people use and secure the systems around them.</p>
      </FadeIn>
      <div className="hero-portrait-stage">
        <div className="portrait-orbit orbit-one" aria-hidden="true" /><div className="portrait-orbit orbit-two" aria-hidden="true" />
        <LivingPortrait />
      </div>
      <FadeIn delay={.24} y={12} className="hero-actions">
        <p className="hero-story-deck">{storyMeta.tagline}</p>
        <ContactButton />
        <a className="work-link" href="#projects">Explore my work <ArrowUpRight size={16} aria-hidden="true" /></a>
        {profile.resumePdf && <a className="work-link" href={profile.resumePdf} target="_blank" rel="noreferrer">View résumé <ArrowUpRight size={16} aria-hidden="true" /></a>}
      </FadeIn>
    </div>
    <div className="hero-footer frame"><a href="#project-film" className="scroll-link"><span><ArrowDown size={15} aria-hidden="true" /></span> Explore the story</a></div>
  </section>;
}
