import { useEffect, useRef, useState } from 'react';
import { Gamepad2, Menu, Search, Terminal, X } from 'lucide-react';
import FadeIn from './FadeIn';
import { navigation, profile } from '../data/portfolio';

interface NavbarProps {
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

export default function Navbar({ onOpenTerminal, onOpenPalette }: NavbarProps) {
  const [active, setActive] = useState('');
  const [expanded, setExpanded] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const ids = new Set<string>(navigation.map(label => label.toLowerCase()));
    const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')].filter(section => ids.has(section.id));
    let frame = 0;
    const measure = () => {
      frame = 0;
      const edge = (document.querySelector('.chapter-rail')?.getBoundingClientRect().bottom ?? header.current?.offsetHeight ?? 0) + Math.min(120, innerHeight * 0.15);
      let current = '';
      for (const section of sections) {
        if (section.getClientRects().length && !section.closest('details:not([open])') && section.getBoundingClientRect().top <= edge) current = section.id;
      }
      if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) current = 'contact';
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setExpanded(false); toggle.current?.focus(); }
    };
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setExpanded(false);
    };
    const wide = matchMedia('(min-width: 681px)');
    const close = () => setExpanded(false);
    wide.addEventListener('change', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', outside);
    return () => {
      wide.removeEventListener('change', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', outside);
    };
  }, [expanded]);
  return <header ref={header} className="site-header">
    <a className="skip-link" href="#main">Skip to content</a>
    <FadeIn y={-12} duration={0.42}>
      <nav aria-label="Primary" className="nav-inner frame">
        <a href="#home" className="monogram" aria-label={profile.name + ' home'} onClick={() => setExpanded(false)}>{profile.initials}<span>.</span></a>
        <div className="nav-right">
          <div id="primary-links" className="nav-links" data-expanded={expanded}>
            {navigation.map(label => {
              const id = label.toLowerCase();
              return <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} className="nav-link" onClick={() => { setActive(id); setExpanded(false); }}>{label}</a>;
            })}
            <div className="nav-mobile-extras">
              <a href="#github" className="nav-link nav-mobile-link" onClick={() => setExpanded(false)}>GitHub</a>
              <a href="#security" className="nav-link nav-mobile-link" onClick={() => setExpanded(false)}>Security</a>
              <button
                type="button"
                className="nav-mobile-terminal"
                onClick={() => { setExpanded(false); onOpenTerminal(); }}
              >
                <Terminal size={16} aria-hidden="true" />
                Open Interactive Terminal
              </button>
            </div>
          </div>
          <div className="nav-tools">
            {!expanded && <a href="#games" className="nav-tool-btn nav-games-shortcut" aria-current={active === 'games' ? 'location' : undefined}>
              <Gamepad2 size={17} aria-hidden="true" /> Games
            </a>}
            <button type="button" className="nav-tool-btn nav-terminal-btn" onClick={() => { setExpanded(false); onOpenTerminal(); }} aria-label="Open interactive terminal">
              <Terminal size={16} aria-hidden="true" />
            </button>
            <button type="button" className="nav-tool-btn nav-palette-btn" onClick={() => { setExpanded(false); onOpenPalette(); }} aria-label="Quick navigation palette (Ctrl+K)">
              <Search size={15} aria-hidden="true" />
              <kbd>Ctrl K</kbd>
            </button>
          </div>
          <button type="button" ref={toggle} className="menu-toggle" aria-expanded={expanded} aria-controls="primary-links" onClick={() => setExpanded(!expanded)}>
            Menu {expanded ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
    </FadeIn>
  </header>;
}
