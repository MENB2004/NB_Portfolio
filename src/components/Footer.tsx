import { ArrowUpRight, FileText, Github, Instagram, Linkedin, Search, Terminal } from 'lucide-react';
import { navigation, profile } from '../data/portfolio';

interface FooterProps {
  onOpenTerminal: () => void;
  onOpenPalette: () => void;
}

export default function Footer({ onOpenTerminal, onOpenPalette }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="frame footer-inner">
        <div className="footer-brand">
          <a href="#home" className="monogram" aria-label={profile.name + ' home'}>
            {profile.initials}<span>.</span>
          </a>
          <p className="footer-role">{profile.name} — {profile.subtitle}</p>
          <p className="footer-tagline">{profile.tagline}</p>
        </div>

        <nav aria-label="Footer navigation" className="footer-links">
          {navigation.map(label => (
            <a key={label} href={`#${label.toLowerCase()}`}>{label}</a>
          ))}
          <a href="#github">GitHub</a>
          <a href="#security">Security</a>
        </nav>

        <div className="footer-actions">
          <button type="button" className="footer-tool-btn" onClick={onOpenTerminal}>
            <Terminal size={15} aria-hidden="true" /> Terminal
          </button>
          <button type="button" className="footer-tool-btn" onClick={onOpenPalette}>
            <Search size={15} aria-hidden="true" /> Quick Nav <kbd>Ctrl K</kbd>
          </button>
          {profile.resumePdf && (
            <a href={profile.resumePdf} target="_blank" rel="noreferrer" className="footer-tool-btn">
              <FileText size={15} aria-hidden="true" /> Résumé <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <div className="frame footer-bottom">
        <p>© {new Date().getFullYear()} {profile.name} All rights reserved.</p>
        <div className="footer-socials">
          <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub">
            <Github size={16} aria-hidden="true" />
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <Linkedin size={16} aria-hidden="true" />
          </a>
          <a href={profile.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
            <Instagram size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
