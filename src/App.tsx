import { useLayoutEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import HeroSection from './sections/HeroSection';
import MarqueeSection from './sections/MarqueeSection';
import AboutSection from './sections/AboutSection';
import SkillsSection from './sections/SkillsSection';
import ProjectsSection from './sections/ProjectsSection';
import GitHubSection from './sections/GitHubSection';
import { ExperienceSection, EducationSection, BeyondSection } from './sections/BackgroundSections';
import SecuritySection from './sections/SecuritySection';
import ContactSection from './sections/ContactSection';
import CustomCursor from './components/CustomCursor';
import ScrollProgress from './components/ScrollProgress';
import BackToTop from './components/BackToTop';
import Navbar from './components/Navbar';

export default function App() {
  const home = ['/', '/index.html'].includes(location.pathname);
  useLayoutEffect(() => {
    if (!home) { document.title = 'Page not found · Portfolio'; return; }
    const hash = location.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const align = () => target.scrollIntoView({ behavior: 'instant' });
    align();
    // The final font metrics can move later sections on a cold visit.
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(event, cancel, { passive: true, once: true, signal: controller.signal });
    }
    void document.fonts.ready.then(() => {
      if (!controller.signal.aborted && location.hash === hash) align();
      cancel();
    });
    return cancel;
  }, [home]);

  if (!home) return <main className="not-found"><p className="small-label">404</p><h1 className="display-heading">Page not found</h1><a className="primary-action" href="/">Back to the portfolio</a></main>;
  return <MotionConfig reducedMotion="user">
    <ScrollProgress /><CustomCursor /><Navbar />
    <main id="main" tabIndex={-1}>
      <HeroSection /><MarqueeSection /><AboutSection /><SkillsSection /><ProjectsSection /><GitHubSection />
      <ExperienceSection /><EducationSection /><SecuritySection /><BeyondSection /><ContactSection />
    </main>
    <BackToTop />
  </MotionConfig>;
}
