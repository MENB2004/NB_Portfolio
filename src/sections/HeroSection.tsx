import { ArrowDown, ArrowUpRight } from 'lucide-react';
import FadeIn from '../components/FadeIn';
import LivingPortrait from '../components/LivingPortrait';
import ContactButton from '../components/ContactButton';
import { profile } from '../data/portfolio';

const subtitleLines = ['Cybersecurity', '& Software', 'Developer'];

export default function HeroSection() {
  return <section id="home" aria-labelledby="hero-title" className="hero-section">
    <FadeIn delay={0.08} y={22} className="hero-title-wrap">
      <h1 id="hero-title" className="hero-heading hero-title">Hi, I'm <span>{profile.name}</span></h1>
    </FadeIn>
    <div className="hero-stage frame">
      <FadeIn delay={0.22} y={18} className="hero-copy">
        <p className="hero-subtitle" aria-label={profile.subtitle}>
          {subtitleLines.map(line => <span key={line}>{line} </span>)}
        </p>
        <p className="hero-tagline">{profile.tagline}</p>
        <p className="hero-intro">{profile.heroDescription}</p>
      </FadeIn>
      <div className="hero-portrait-stage">
        <div aria-hidden="true" className="portrait-orbit orbit-one" />
        <div aria-hidden="true" className="portrait-orbit orbit-two" />
        <LivingPortrait />
      </div>
      <FadeIn delay={0.37} y={16} className="hero-actions">
        <ContactButton />
        <a className="work-link" href="#projects">Explore my work <ArrowUpRight size={17} aria-hidden="true" /></a>
        {profile.resumePdf && <a className="work-link" href={profile.resumePdf} target="_blank" rel="noreferrer">View résumé <ArrowUpRight size={17} aria-hidden="true" /></a>}
      </FadeIn>
    </div>
    <div className="hero-footer frame"><a href="#about" className="scroll-link"><span><ArrowDown size={14} aria-hidden="true" /></span> Scroll to explore</a></div>
  </section>;
}
