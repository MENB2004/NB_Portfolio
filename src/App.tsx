import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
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
import Footer from './components/Footer';
import ArcadeRoom from './arcade/ArcadeRoom';
import { VoiceAssistantProvider } from './voice/VoiceAssistantProvider';
import { useVoiceAssistant } from './voice/voiceContext';
import type { GameId } from './arcade/catalog';
import type { Project } from './data/portfolio';

const InteractiveTerminal = lazy(() => import('./components/InteractiveTerminal'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const VoiceAssistantWidget = lazy(() => import('./voice/VoiceAssistantWidget'));

function revealTarget(id: string) {
  return document.getElementById(id);
}

function PortfolioShell() {
  const home = ['/', '/index.html'].includes(location.pathname);
  const { notifyProjectOpen, notifyGameActive } = useVoiceAssistant();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [gameFromTerminal, setGameFromTerminal] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalMounted, setTerminalMounted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);

  const openProject = useCallback(
    (project: Project) => {
      setSelectedProject(project);
      notifyProjectOpen(project);
    },
    [notifyProjectOpen],
  );

  const openTerminal = useCallback(() => {
    setPaletteOpen(false);
    setTerminalMounted(true);
    setTerminalOpen(true);
  }, []);

  const openPalette = useCallback(() => {
    setTerminalOpen(false);
    setPaletteMounted(true);
    setPaletteOpen(true);
  }, []);

  const navigateTo = useCallback((hash: string) => {
    const id = hash.replace(/^#/, '');
    const el = revealTarget(id);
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
        setSelectedProject(null);
        setSelectedGame(null);
        setTerminalOpen(false);
        setPaletteMounted(true);
        setPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [home]);

  useLayoutEffect(() => {
    if (!home) { document.title = 'Page not found · Portfolio'; return; }
    const hash = location.hash;
    const target = revealTarget(hash.slice(1));
    if (!target) return;
    const align = () => target.scrollIntoView({ behavior: 'instant' });
    align();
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

  if (!home) {
    return (
      <main className="not-found">
        <p className="small-label">404</p>
        <h1 className="display-heading">Page not found</h1>
        <a className="primary-action" href="/">Back to the portfolio</a>
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <CustomCursor />
      <Navbar onOpenTerminal={openTerminal} onOpenPalette={openPalette} />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <MarqueeSection />
        <AboutSection />
        <div id="chapter-02">
          <SkillsSection onOpenProject={openProject} />
          <ExperienceSection />
          <EducationSection />
          <BeyondSection />
        </div>
        <div id="chapter-03">
          <ProjectsSection
            selected={selectedProject}
            onOpen={openProject}
            onClose={() => setSelectedProject(null)}
          />
        </div>
        <div id="chapter-04">
          <GitHubProfileSection />
          <ContributionActivitySection />
          <SecuritySection />
          <ArcadeRoom
            selected={selectedGame}
            fromTerminal={gameFromTerminal}
            onSelect={id => {
              if (id) setGameFromTerminal(false);
              else if (gameFromTerminal) openTerminal();
              setSelectedGame(id);
              notifyGameActive(Boolean(id));
            }}
            onOpenTerminal={openTerminal}
            onNavigate={navigateTo}
            onOpenProject={project => {
              const targetHash = '#project-' + project.id;
              if (location.hash === targetHash) {
                navigateTo(targetHash);
                requestAnimationFrame(() => openProject(project));
              } else {
                location.hash = targetHash;
              }
            }}
          />
        </div>
        <div id="chapter-05"><ContactSection /></div>
      </main>
      <Footer onOpenTerminal={openTerminal} onOpenPalette={openPalette} />
      {terminalMounted && (
        <Suspense fallback={null}>
          <InteractiveTerminal
            open={terminalOpen}
            onClose={() => setTerminalOpen(false)}
            onNavigate={navigateTo}
            onOpenGames={id => {
              setTerminalOpen(false);
              navigateTo('#games');
              if (id) { setGameFromTerminal(true); setSelectedGame(id); notifyGameActive(true); }
              else requestAnimationFrame(() => document.getElementById('games-title')?.focus({ preventScroll: true }));
            }}
            onOpenProject={project => {
              setTerminalOpen(false);
              const targetHash = '#project-' + project.id;
              if (location.hash === targetHash) {
                navigateTo(targetHash);
                requestAnimationFrame(() => openProject(project));
              } else {
                location.hash = targetHash;
              }
            }}
          />
        </Suspense>
      )}
      {paletteMounted && (
        <Suspense fallback={null}>
          <CommandPalette
            onOpenProject={openProject}
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onNavigate={navigateTo}
            onOpenTerminal={openTerminal}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <VoiceAssistantWidget />
      </Suspense>
      <BackToTop />
    </MotionConfig>
  );
}

export default function App() {
  return (
    <VoiceAssistantProvider>
      <PortfolioShell />
    </VoiceAssistantProvider>
  );
}
