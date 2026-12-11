import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import HeroSection from './sections/HeroSection';
import MarqueeSection from './sections/MarqueeSection';
import AboutSection from './sections/AboutSection';
import SkillsSection from './sections/SkillsSection';
import ProjectsSection from './sections/ProjectsSection';
import { GitHubProfileSection, ContributionActivitySection } from './sections/GitHubSection';
import { ExperienceSection, EducationSection, BeyondSection } from './sections/BackgroundSections';
import SecuritySection from './sections/SecuritySection';
import ContactSection from './sections/ContactSection';
import CustomCursor from './components/CustomCursor';
import ScrollProgress from './components/ScrollProgress';
import BackToTop from './components/BackToTop';
import Navbar from './components/Navbar';
import InteractiveTerminal from './components/InteractiveTerminal';
import CommandPalette from './components/CommandPalette';
import Footer from './components/Footer';
import ArcadeRoom from './arcade/ArcadeRoom';
import type { GameId } from './arcade/catalog';

export default function App() {
  const home = ['/', '/index.html'].includes(location.pathname);
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const navigateTo = useCallback((hash: string) => {
    const id = hash.replace(/^#/, '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView();
      history.replaceState(null, '', '#' + id);
    }
  }, []);

  useEffect(() => {
    if (!home) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSelectedGame(null);
        setTerminalOpen(false);
        setPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [home]);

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
    <ScrollProgress />
    <CustomCursor />
    <Navbar onOpenTerminal={() => { setPaletteOpen(false); setTerminalOpen(true); }} onOpenPalette={() => { setTerminalOpen(false); setPaletteOpen(true); }} />
    <main id="main" tabIndex={-1}>
      <HeroSection /><MarqueeSection /><AboutSection /><SkillsSection /><GitHubProfileSection /><ProjectsSection /><ContributionActivitySection />
      <ExperienceSection /><EducationSection /><SecuritySection /><BeyondSection /><ArcadeRoom selected={selectedGame} onSelect={setSelectedGame} /><ContactSection />
    </main>
    <Footer onOpenTerminal={() => { setPaletteOpen(false); setTerminalOpen(true); }} onOpenPalette={() => { setTerminalOpen(false); setPaletteOpen(true); }} />
    <InteractiveTerminal open={terminalOpen} onClose={() => setTerminalOpen(false)} onNavigate={navigateTo} onOpenGames={id => {
      setTerminalOpen(false);
      navigateTo('#games');
      if (id) setSelectedGame(id);
      else requestAnimationFrame(() => document.getElementById('games-title')?.focus({ preventScroll: true }));
    }} />
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={navigateTo} onOpenTerminal={() => setTerminalOpen(true)} />
    <BackToTop />
  </MotionConfig>;
}
